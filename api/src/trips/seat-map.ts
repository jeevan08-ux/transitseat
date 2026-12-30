import { isHoldExpired } from '../bookings/hold';
import { LAYOUT_SHAPE } from '../buses/seat-layout';
import type { BusType } from '../buses/seat-layout';

export type SeatStatus = 'AVAILABLE' | 'HELD' | 'BOOKED';

export interface TripSeatRow {
  label: string;
  rowNo: number;
  colNo: number;
  deck: 'LOWER' | 'UPPER';
  status: SeatStatus;
  holdExpiresAt: Date | null;
}

export interface SeatCell {
  label: string;
  colNo: number;
  status: SeatStatus;
  aisleBefore: boolean;
}

export interface SeatMapRow {
  rowNo: number;
  seats: SeatCell[];
}

export interface SeatMapDeck {
  deck: 'LOWER' | 'UPPER';
  rows: SeatMapRow[];
}

export interface SeatMap {
  decks: SeatMapDeck[];
  totalSeats: number;
  availableSeats: number;
}

function effectiveStatus(seat: TripSeatRow, now: Date): SeatStatus {
  if (seat.status === 'HELD' && isHoldExpired(seat.holdExpiresAt, now)) {
    return 'AVAILABLE';
  }
  return seat.status;
}

export function buildSeatMap(
  type: BusType,
  seats: TripSeatRow[],
  now: Date = new Date(),
): SeatMap {
  const { aisleAfter } = LAYOUT_SHAPE[type];
  const decks: SeatMapDeck[] = [];
  let availableSeats = 0;

  for (const deck of ['LOWER', 'UPPER'] as const) {
    const byRow = new Map<number, SeatCell[]>();
    for (const seat of seats.filter((s) => s.deck === deck)) {
      const status = effectiveStatus(seat, now);
      if (status === 'AVAILABLE') availableSeats++;
      const cells = byRow.get(seat.rowNo) ?? [];
      cells.push({
        label: seat.label,
        colNo: seat.colNo,
        status,
        aisleBefore: seat.colNo === aisleAfter + 1,
      });
      byRow.set(seat.rowNo, cells);
    }
    if (byRow.size === 0) continue;

    const rows = [...byRow.entries()]
      .sort(([a], [b]) => a - b)
      .map(([rowNo, cells]) => ({
        rowNo,
        seats: cells.sort((a, b) => a.colNo - b.colNo),
      }));
    decks.push({ deck, rows });
  }

  return { decks, totalSeats: seats.length, availableSeats };
}