import { Logger } from '@nestjs/common';
import { InMemoryTripGenerationStore } from './testing/in-memory-trip-generation-store';
import { ScheduleInfo } from './trip-generation-store';
import { TripGenerationService } from './trip-generation.service';

const now = new Date('2026-12-16T05:00:00Z');
const nextDay = new Date('2026-12-17T05:00:00Z');
const everyDay = [0, 1, 2, 3, 4, 5, 6];

const schedule = (overrides: Partial<ScheduleInfo> = {}): ScheduleInfo => ({
  id: 1,
  departureTime: '22:00',
  daysOfWeek: everyDay,
  durationMinutes: 600,
  price: 750,
  seatLabels: ['1A', '1B', '1C', '1D'],
  ...overrides,
});

function setup(...schedules: ScheduleInfo[]) {
  const store = new InMemoryTripGenerationStore();
  store.schedules.push(...schedules);
  return { store, service: new TripGenerationService(store) };
}

describe('TripGenerationService', () => {
  it('creates 30 days of trips and copies the price and seats onto each', async () => {
    const { service, store } = setup(schedule());
    const result = await service.generate(now);
    expect(result).toEqual({ created: 30, skipped: 0, failedSchedules: [] });
    expect(store.trips).toHaveLength(30);
    expect(store.trips[0].price).toBe(750);
    expect(store.trips[0].seatLabels).toEqual(['1A', '1B', '1C', '1D']);
  });

  it('creates nothing new when the job runs twice', async () => {
    const { service, store } = setup(schedule());
    await service.generate(now);
    const second = await service.generate(now);
    expect(second).toEqual({ created: 0, skipped: 30, failedSchedules: [] });
    expect(store.trips).toHaveLength(30);
  });

  it('only creates trips on the chosen weekdays', async () => {
    const { service, store } = setup(schedule({ daysOfWeek: [1, 5] }));
    await service.generate(now);
    expect(store.trips).toHaveLength(8);
    for (const trip of store.trips) {
      const weekday = new Date(`${trip.tripDate}T00:00:00Z`).getUTCDay();
      expect([1, 5]).toContain(weekday);
    }
  });

  it('adds only the newly reachable day on the next daily run', async () => {
    const { service, store } = setup(schedule());
    await service.generate(now);
    const next = await service.generate(nextDay);
    expect(next.created).toBe(1);
    expect(next.skipped).toBe(29);
    expect(store.trips.map((t) => t.tripDate)).toContain('2027-01-15');
  });

  it('keeps the price an existing trip was created with', async () => {
    const { service, store } = setup(schedule());
    await service.generate(now);
    store.schedules[0].price = 900;
    await service.generate(nextDay);
    expect(store.trips.find((t) => t.tripDate === '2026-12-17')!.price).toBe(750);
    expect(store.trips.find((t) => t.tripDate === '2027-01-15')!.price).toBe(900);
  });

  it('skips a broken schedule and still generates the others', async () => {
    const warn = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    const { service, store } = setup(
      schedule({ id: 1, departureTime: '25:99' }),
      schedule({ id: 2 }),
    );
    const result = await service.generate(now);
    expect(result.failedSchedules).toEqual([1]);
    expect(result.created).toBe(30);
    expect(store.trips.every((t) => t.scheduleId === 2)).toBe(true);
    warn.mockRestore();
  });
});