import { generateSeatLayout } from '../buses/seat-layout';
import type { BusType } from '../buses/seat-layout';
import { buildSeatMap, SeatMap, TripSeatRow } from './seat-map';

const now = new Date('2026-12-16T05:00:00Z');
const minutes = (m: number) => new Date(now.getTime() + m * 60000);

function seatsFor(
  type: BusType,
  rows: number,
  overrides: Record<string, Partial<TripSeatRow>> = {},
): TripSeatRow[] {
  return generateSeatLayout(type, rows).map((s) => ({
    ...s,
    status: 'AVAILABLE' as const,
    holdExpiresAt: null,
    ...overrides[s.label],
  }));
}

const cell = (map: SeatMap, label: string) =>
  map.decks
    .flatMap((d) => d.rows)
    .flatMap((r) => r.seats)
    .find((s) => s.label === label)!;

describe('buildSeatMap', () => {
  it('draws a seater bus as rows of 2 + 2 with the aisle in the middle', () => {
    const map = buildSeatMap('SEATER', seatsFor('SEATER', 3), now);
    expect(map.decks).toHaveLength(1);
    expect(map.decks[0].deck).toBe('LOWER');
    expect(map.decks[0].rows).toHaveLength(3);
    const firstRow = map.decks[0].rows[0];
    expect(firstRow.seats.map((s) => s.label)).toEqual(['1A', '1B', '1C', '1D']);
    expect(firstRow.seats.map((s) => s.aisleBefore)).toEqual([false, false, true, false]);
  });

  it('draws a sleeper bus as two decks of 1 + 2', () => {
    const map = buildSeatMap('SLEEPER', seatsFor('SLEEPER', 2), now);
    expect(map.decks.map((d) => d.deck)).toEqual(['LOWER', 'UPPER']);
    const lowerFirstRow = map.decks[0].rows[0];
    expect(lowerFirstRow.seats.map((s) => s.label)).toEqual(['L1A', 'L1B', 'L1C']);
    expect(lowerFirstRow.seats.map((s) => s.aisleBefore)).toEqual([false, true, false]);
  });

  it('counts the seats and how many can still be picked', () => {
    const map = buildSeatMap(
      'SEATER',
      seatsFor('SEATER', 3, {
        '1A': { status: 'BOOKED' },
        '1B': { status: 'HELD', holdExpiresAt: minutes(5) },
      }),
      now,
    );
    expect(map.totalSeats).toBe(12);
    expect(map.availableSeats).toBe(10);
  });

  it('shows a run-out hold as available and a live hold as held', () => {
    const map = buildSeatMap(
      'SEATER',
      seatsFor('SEATER', 2, {
        '1A': { status: 'HELD', holdExpiresAt: minutes(-1) },
        '1B': { status: 'HELD', holdExpiresAt: minutes(5) },
      }),
      now,
    );
    expect(cell(map, '1A').status).toBe('AVAILABLE');
    expect(cell(map, '1B').status).toBe('HELD');
  });

  it('treats a held seat with no expiry as available', () => {
    const map = buildSeatMap(
      'SEATER',
      seatsFor('SEATER', 1, { '1A': { status: 'HELD', holdExpiresAt: null } }),
      now,
    );
    expect(cell(map, '1A').status).toBe('AVAILABLE');
  });

  it('exposes only what the seat map needs', () => {
    const map = buildSeatMap('SEATER', seatsFor('SEATER', 1), now);
    expect(Object.keys(cell(map, '1A')).sort()).toEqual([
      'aisleBefore', 'colNo', 'label', 'status',
    ]);
  });

  it('orders rows and seats whatever order the database returns them in', () => {
    const shuffled = [...seatsFor('SEATER', 2)].reverse();
    const map = buildSeatMap('SEATER', shuffled, now);
    expect(map.decks[0].rows.map((r) => r.rowNo)).toEqual([1, 2]);
    expect(map.decks[0].rows[0].seats.map((s) => s.label)).toEqual([
      '1A', '1B', '1C', '1D',
    ]);
  });
});