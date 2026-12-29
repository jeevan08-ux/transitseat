import {
  BadRequestException, ConflictException, Injectable, NotFoundException,
} from '@nestjs/common';
import { generateSeatLayout } from '../buses/seat-layout';
import { Role } from '../auth/roles.decorator';
import { CreateBusDto } from './dto/create-bus.dto';
import { CreateRouteDto } from './dto/create-route.dto';
import { CreateScheduleDto } from './dto/create-schedule.dto';
import {
  InventoryStore, StopRecord, StoredBus, StoredRoute, StoredSchedule,
} from './inventory-store';

export interface Actor {
  id: number;
  role: Role;
}

export function normalizeRegistration(value: string): string {
  return value.replace(/[\s-]/g, '').toUpperCase();
}

@Injectable()
export class InventoryService {
  constructor(private readonly store: InventoryStore) {}

  async createBus(actor: Actor, dto: CreateBusDto): Promise<StoredBus> {
    const registrationNo = normalizeRegistration(dto.registrationNo);
    if (await this.store.findBusByRegistration(registrationNo)) {
      throw new ConflictException('A bus with this registration number already exists');
    }
    return this.store.createBus({
      operatorId: actor.id,
      name: dto.name.trim(),
      registrationNo,
      type: dto.type,
      seats: generateSeatLayout(dto.type, dto.rows),
    });
  }

  async createRoute(dto: CreateRouteDto): Promise<StoredRoute> {
    const originCity = dto.originCity.trim();
    const destinationCity = dto.destinationCity.trim();
    if (originCity.toLowerCase() === destinationCity.toLowerCase()) {
      throw new BadRequestException('Origin and destination must be different');
    }
    if (await this.store.findRouteByCities(originCity, destinationCity)) {
      throw new ConflictException('This route already exists');
    }
    const stops: StopRecord[] = dto.stops.map((s) => ({
      type: s.type,
      name: s.name.trim(),
      offsetMinutes: s.offsetMinutes,
    }));
    this.checkStops(stops);
    return this.store.createRoute({
      originCity,
      destinationCity,
      distanceKm: dto.distanceKm,
      durationMinutes: dto.durationMinutes,
      stops,
    });
  }

  async createSchedule(actor: Actor, dto: CreateScheduleDto): Promise<StoredSchedule> {
    const route = await this.store.findRoute(dto.routeId);
    if (!route) throw new NotFoundException('Route not found');

    const bus = await this.store.findBus(dto.busId);
    if (!bus || (actor.role !== 'ADMIN' && bus.operatorId !== actor.id)) {
      throw new NotFoundException('Bus not found');
    }
    if (!bus.isActive) {
      throw new BadRequestException('This bus is not active');
    }

    const daysOfWeek = [...new Set(dto.daysOfWeek)].sort((a, b) => a - b);
    const existing = await this.store.listSchedulesForBus(bus.id);
    const clash = existing.some(
      (s) =>
        s.isActive &&
        s.departureTime === dto.departureTime &&
        s.daysOfWeek.some((d) => daysOfWeek.includes(d)),
    );
    if (clash) {
      throw new ConflictException(
        'This bus already has a schedule at that time on one of those days',
      );
    }

    return this.store.createSchedule({
      routeId: route.id,
      busId: bus.id,
      departureTime: dto.departureTime,
      daysOfWeek,
      price: dto.price,
    });
  }

  private checkStops(stops: StopRecord[]): void {
    const boarding = stops.filter((s) => s.type === 'BOARDING');
    const dropping = stops.filter((s) => s.type === 'DROPPING');
    if (boarding.length === 0 || dropping.length === 0) {
      throw new BadRequestException(
        'A route needs at least one boarding stop and one dropping stop',
      );
    }
    if (boarding.some((s) => s.offsetMinutes > 0)) {
      throw new BadRequestException('Boarding stops must be at or before departure');
    }
    for (const group of [boarding, dropping]) {
      const names = group.map((s) => s.name.toLowerCase());
      if (new Set(names).size !== names.length) {
        throw new BadRequestException('A stop name is used more than once');
      }
    }
  }
}