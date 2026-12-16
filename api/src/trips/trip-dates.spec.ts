import { planTrips } from './trip-dates';

// Wed 16 Dec 2026, 10:30 India time
const now = new Date('2026-12-16T05:00:00Z');
const everyDay = [0, 1, 2, 3, 4, 5, 6];

describe('planTrips', () => {
  it('creates one trip per day for a daily schedule', () => {
    const trips = planTrips({
      daysOfWeek: everyDay,
      departureTime: '22:00',
      durationMinutes: 600,
      from: now,
    });
    expect(trips).toHaveLength(30);
    expect(trips[0].tripDate).toBe('2026-12-16');
    expect(trips[29].tripDate).toBe('2027-01-14');
  });

  it('only returns the chosen weekdays', () => {
    const trips = planTrips({
      daysOfWeek: [1, 5], // Monday and Friday
      departureTime: '22:00',
      durationMinutes: 600,
      from: now,
    });
    expect(trips.map((t) => t.tripDate)).toEqual([
      '2026-12-18',
      '2026-12-21',
      '2026-12-25',
      '2026-12-28',
      '2027-01-01',
      '2027-01-04',
      '2027-01-08',
      '2027-01-11',
    ]);
  });

  it('converts India departure time to UTC and adds the duration', () => {
    const [first] = planTrips({
      daysOfWeek: everyDay,
      departureTime: '22:00',
      durationMinutes: 600,
      from: now,
    });
    expect(first.departureAt.toISOString()).toBe('2026-12-16T16:30:00.000Z');
    expect(first.arrivalAt.toISOString()).toBe('2026-12-17T02:30:00.000Z');
  });

  it('skips a trip that has already departed today', () => {
    const late = new Date('2026-12-16T17:00:00Z'); // 22:30 India time
    const trips = planTrips({
      daysOfWeek: everyDay,
      departureTime: '22:00',
      durationMinutes: 600,
      from: late,
    });
    expect(trips).toHaveLength(29);
    expect(trips[0].tripDate).toBe('2026-12-17');
  });

  it('uses the India date when UTC is still on the previous day', () => {
    const earlyIst = new Date('2026-12-16T20:00:00Z'); // 17 Dec, 01:30 India time
    const [first] = planTrips({
      daysOfWeek: everyDay,
      departureTime: '22:00',
      durationMinutes: 600,
      from: earlyIst,
    });
    expect(first.tripDate).toBe('2026-12-17');
  });

  it('keeps the trip date in India time for early morning departures', () => {
    const [first] = planTrips({
      daysOfWeek: everyDay,
      departureTime: '04:00',
      durationMinutes: 300,
      from: now,
    });
    expect(first.tripDate).toBe('2026-12-17');
    expect(first.departureAt.toISOString()).toBe('2026-12-16T22:30:00.000Z');
  });

  it('returns nothing when no days are selected', () => {
    expect(
      planTrips({
        daysOfWeek: [],
        departureTime: '22:00',
        durationMinutes: 600,
        from: now,
      }),
    ).toEqual([]);
  });

  it('rejects an invalid departure time', () => {
    expect(() =>
      planTrips({
        daysOfWeek: everyDay,
        departureTime: '25:99',
        durationMinutes: 600,
        from: now,
      }),
    ).toThrow('Invalid departure time');
  });
});