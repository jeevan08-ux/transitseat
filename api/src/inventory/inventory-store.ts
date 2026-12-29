import { GeneratedSeat } from '../buses/seat-layout';
import type { BusType } from '../buses/seat-layout';

export interface StoredBus {
  id: number;
  operatorId: number;
  name: string;
  registrationNo: string;
  type: BusType;
  isActive: boolean;
  seatCount: number;
}

export interface NewBus {
  operatorId: number;
  name: string;
  registrationNo: string;
  type: BusType;
  seats: GeneratedSeat[];
}

export interface StopRecord {
  type: 'BOARDING' | 'DROPPING';
  name: string;
  offsetMinutes: number;
}

export interface StoredRoute {
  id: number;
  originCity: string;
  destinationCity: string;
  distanceKm: number;
  durationMinutes: number;
  stops: StopRecord[];
}

export type NewRoute = Omit<StoredRoute, 'id'>;

export interface StoredSchedule {
  id: number;
  routeId: number;
  busId: number;
  departureTime: string;
  daysOfWeek: number[];
  price: number;
  isActive: boolean;
}

export type NewSchedule = Omit<StoredSchedule, 'id' | 'isActive'>;

export abstract class InventoryStore {
  abstract findBusByRegistration(registrationNo: string): Promise<StoredBus | null>;
  abstract findBus(id: number): Promise<StoredBus | null>;
  abstract createBus(bus: NewBus): Promise<StoredBus>;

  abstract findRouteByCities(origin: string, destination: string): Promise<StoredRoute | null>;
  abstract findRoute(id: number): Promise<StoredRoute | null>;
  abstract createRoute(route: NewRoute): Promise<StoredRoute>;

  abstract listSchedulesForBus(busId: number): Promise<StoredSchedule[]>;
  abstract createSchedule(schedule: NewSchedule): Promise<StoredSchedule>;
}