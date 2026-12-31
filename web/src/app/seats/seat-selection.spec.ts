import { MAX_SEATS, pruneSelection, toggleSeat, totalFor } from './seat-selection';
import { SeatMap, SeatStatus } from './seat.models';

const seat = (label: string, status: SeatStatus = 'AVAILABLE') => ({ label, status });

const mapOf = (cells: [string, SeatStatus][]): SeatMap => ({
  decks: [
    {
      deck: 'LOWER',
      rows: [
        {
          rowNo: 1,
          seats: cells.map(([label, status], i) => ({
            label,
            status,
            colNo: i + 1,
            aisleBefore: false,
          })),
        },
      ],
    },
  ],
  totalSeats: cells.length,
  availableSeats: cells.filter(([, s]) => s === 'AVAILABLE').length,
});

describe('toggleSeat', () => {
  it('selects an available seat', () => {
    expect(toggleSeat([], seat('1A'))).toEqual({ selected: ['1A'], blocked: null });
  });

  it('keeps the order seats were picked in', () => {
    const first = toggleSeat([], seat('2B'));
    expect(toggleSeat(first.selected, seat('1A')).selected).toEqual(['2B', '1A']);
  });

  it('deselects a selected seat', () => {
    expect(toggleSeat(['1A', '1B'], seat('1A'))).toEqual({
      selected: ['1B'],
      blocked: null,
    });
  });

  it('does not change the list it was given', () => {
    const original = ['1A'];
    toggleSeat(original, seat('1B'));
    expect(original).toEqual(['1A']);
  });

  it('refuses a held or booked seat', () => {
    for (const status of ['HELD', 'BOOKED'] as const) {
      expect(toggleSeat([], seat('1A', status))).toEqual({
        selected: [],
        blocked: 'unavailable',
      });
    }
  });

  it('refuses a seat beyond the limit', () => {
    const full = ['1A', '1B', '1C', '1D', '2A', '2B'];
    expect(full).toHaveLength(MAX_SEATS);
    expect(toggleSeat(full, seat('2C'))).toEqual({ selected: full, blocked: 'max' });
  });

  it('still lets a seat be deselected when the selection is full', () => {
    const full = ['1A', '1B', '1C', '1D', '2A', '2B'];
    expect(toggleSeat(full, seat('2B')).selected).toHaveLength(5);
  });

  it('lets a selected seat be deselected even if it was taken meanwhile', () => {
    expect(toggleSeat(['1A'], seat('1A', 'BOOKED'))).toEqual({
      selected: [],
      blocked: null,
    });
  });
});

describe('totalFor', () => {
  it('multiplies the price by the number of seats', () => {
    expect(totalFor(750, 3)).toBe(2250);
  });

  it('avoids floating point drift', () => {
    expect(totalFor(0.1, 3)).toBe(0.3);
  });

  it('is zero for no seats', () => {
    expect(totalFor(750, 0)).toBe(0);
  });
});

describe('pruneSelection', () => {
  it('keeps seats that are still available', () => {
    const map = mapOf([['1A', 'AVAILABLE'], ['1B', 'AVAILABLE']]);
    expect(pruneSelection(['1A', '1B'], map)).toEqual({
      selected: ['1A', '1B'],
      removed: [],
    });
  });

  it('removes seats that were taken and reports them', () => {
    const map = mapOf([['1A', 'AVAILABLE'], ['1B', 'BOOKED'], ['1C', 'HELD']]);
    expect(pruneSelection(['1A', '1B', '1C'], map)).toEqual({
      selected: ['1A'],
      removed: ['1B', '1C'],
    });
  });

  it('removes labels that are not on the bus at all', () => {
    const map = mapOf([['1A', 'AVAILABLE']]);
    expect(pruneSelection(['9Z'], map)).toEqual({ selected: [], removed: ['9Z'] });
  });
});