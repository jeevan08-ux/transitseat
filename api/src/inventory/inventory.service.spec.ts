import { BadRequestException, ConflictException, NotFoundException,} from '@nestjs/common';
import { CreateBusDto } from './dto/create-bus.dto';
import { CreateRouteDto } from './dto/create-route.dto';
import { CreateScheduleDto } from './dto/create-schedule.dto';
import { InventoryService } from './inventory.service';
import { InMemoryInventoryStore } from './testing/in-memory-inventory-store';

const operator = { id: 10, role: 'OPERATOR' as const };
const otherOperator = { id: 11, role: 'OPERATOR' as const };
const admin = { id: 1, role: 'ADMIN' as const };

const busDto = (overrides: Partial<CreateBusDto> = {}): CreateBusDto => ({
  name: 'Kovai Express',
  registrationNo: 'TN38AB1234',
  type: 'SEATER',
  rows: 10,
  ...overrides,
});

const routeDto = (overrides: Partial<CreateRouteDto> = {}): CreateRouteDto => ({
  originCity: 'Coimbatore',
  destinationCity: 'Chennai',
  distanceKm: 500,
  durationMinutes: 600,
  stops: [
    { type: 'BOARDING', name: 'Gandhipuram', offsetMinutes: -30 },
    { type: 'BOARDING', name: 'Singanallur', offsetMinutes: 0 },
    { type: 'DROPPING', name: 'Koyambedu', offsetMinutes: 0 },
  ],
  ...overrides,
});

const scheduleDto = (
  overrides: Partial<CreateScheduleDto> = {},
): CreateScheduleDto => ({
  routeId: 1,
  busId: 1,
  departureTime: '22:00',
  daysOfWeek: [1, 5],
  price: 750,
  ...overrides,
});

function setup() {
  const store = new InMemoryInventoryStore();
  return { store, service: new InventoryService(store) };
}

async function withBusAndRoute() {
  const ctx = setup();
  await ctx.service.createBus(operator, busDto());
  await ctx.service.createRoute(routeDto());
  return ctx;
}

describe('InventoryService buses', () => {
  it('creates a seater bus with its seats and a tidied registration number', async () => {
    const { service } = setup();
    const bus = await service.createBus(operator, busDto({ registrationNo: 'tn 38-ab 1234' }));
    expect(bus.registrationNo).toBe('TN38AB1234');
    expect(bus.operatorId).toBe(10);
    expect(bus.seatCount).toBe(40);
  });

  it('creates both decks for a sleeper bus', async () => {
    const { service } = setup();
    const bus = await service.createBus(operator, busDto({ type: 'SLEEPER', rows: 6 }));
    expect(bus.seatCount).toBe(36);
  });

  it('rejects a duplicate registration however it is typed', async () => {
    const { service } = setup();
    await service.createBus(operator, busDto());
    await expect(
      service.createBus(otherOperator, busDto({ registrationNo: 'tn-38-ab-1234' })),
    ).rejects.toThrow(ConflictException);
  });
});

describe('InventoryService routes', () => {
  it('creates a route with trimmed names', async () => {
    const { service } = setup();
    const route = await service.createRoute(
      routeDto({ originCity: ' Coimbatore ', destinationCity: 'Chennai ' }),
    );
    expect(route.originCity).toBe('Coimbatore');
    expect(route.destinationCity).toBe('Chennai');
    expect(route.stops).toHaveLength(3);
  });

  it('rejects the same origin and destination in any letter case', async () => {
    const { service } = setup();
    await expect(
      service.createRoute(routeDto({ destinationCity: 'COIMBATORE' })),
    ).rejects.toThrow('different');
  });

  it('rejects a duplicate route in any letter case', async () => {
    const { service } = setup();
    await service.createRoute(routeDto());
    await expect(
      service.createRoute(routeDto({ originCity: 'coimbatore', destinationCity: 'chennai' })),
    ).rejects.toThrow(ConflictException);
  });

  it('needs at least one boarding and one dropping stop', async () => {
    const { service } = setup();
    const onlyBoarding = routeDto().stops.filter((s) => s.type === 'BOARDING');
    await expect(
      service.createRoute(routeDto({ stops: onlyBoarding })),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects a boarding stop after departure', async () => {
    const { service } = setup();
    await expect(
      service.createRoute(
        routeDto({
          stops: [
            { type: 'BOARDING', name: 'Gandhipuram', offsetMinutes: 15 },
            { type: 'DROPPING', name: 'Koyambedu', offsetMinutes: 0 },
          ],
        }),
      ),
    ).rejects.toThrow('at or before departure');
  });

  it('rejects a repeated stop name of the same type', async () => {
    const { service } = setup();
    await expect(
      service.createRoute(
        routeDto({
          stops: [
            { type: 'BOARDING', name: 'Gandhipuram', offsetMinutes: -30 },
            { type: 'BOARDING', name: 'gandhipuram', offsetMinutes: -10 },
            { type: 'DROPPING', name: 'Koyambedu', offsetMinutes: 0 },
          ],
        }),
      ),
    ).rejects.toThrow('more than once');
  });
});

describe('InventoryService schedules', () => {
  it('creates a schedule with sorted, unique days', async () => {
    const { service } = await withBusAndRoute();
    const schedule = await service.createSchedule(
      operator,
      scheduleDto({ daysOfWeek: [5, 1, 5] }),
    );
    expect(schedule.daysOfWeek).toEqual([1, 5]);
    expect(schedule.price).toBe(750);
    expect(schedule.isActive).toBe(true);
  });

  it("treats another operator's bus as not found", async () => {
    const { service } = await withBusAndRoute();
    await expect(
      service.createSchedule(otherOperator, scheduleDto()),
    ).rejects.toThrow(NotFoundException);
  });

  it('lets an admin schedule any bus', async () => {
    const { service } = await withBusAndRoute();
    await expect(service.createSchedule(admin, scheduleDto())).resolves.toBeDefined();
  });

  it('rejects an unknown route or bus', async () => {
    const { service } = await withBusAndRoute();
    await expect(
      service.createSchedule(operator, scheduleDto({ routeId: 99 })),
    ).rejects.toThrow('Route not found');
    await expect(
      service.createSchedule(operator, scheduleDto({ busId: 99 })),
    ).rejects.toThrow('Bus not found');
  });

  it('rejects an inactive bus', async () => {
    const { service, store } = await withBusAndRoute();
    store.setBusActive(1, false);
    await expect(service.createSchedule(operator, scheduleDto())).rejects.toThrow(
      'not active',
    );
  });

  it('rejects the same time on an overlapping day for the same bus', async () => {
    const { service } = await withBusAndRoute();
    await service.createSchedule(operator, scheduleDto({ daysOfWeek: [1, 5] }));
    await expect(
      service.createSchedule(operator, scheduleDto({ daysOfWeek: [5, 6] })),
    ).rejects.toThrow(ConflictException);
  });

  it('allows the same time on other days, or other times on the same days', async () => {
    const { service } = await withBusAndRoute();
    await service.createSchedule(operator, scheduleDto({ daysOfWeek: [1, 5] }));
    await expect(
      service.createSchedule(operator, scheduleDto({ daysOfWeek: [2, 3] })),
    ).resolves.toBeDefined();
    await expect(
      service.createSchedule(operator, scheduleDto({ departureTime: '06:00' })),
    ).resolves.toBeDefined();
  });
});