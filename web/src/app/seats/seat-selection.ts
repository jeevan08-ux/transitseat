import { SeatCell, SeatMap, SeatStatus } from './seat.models';

export const MAX_SEATS = 6;

export interface ToggleResult {
  selected: string[];
  blocked: 'max' | 'unavailable' | null;
}

export function toggleSeat(
  selected: string[],
  seat: { label: string; status: SeatStatus },
  max: number = MAX_SEATS,
): ToggleResult {
  if (selected.includes(seat.label)) {
    return { selected: selected.filter((l) => l !== seat.label), blocked: null };
  }
  if (seat.status !== 'AVAILABLE') return { selected, blocked: 'unavailable' };
  if (selected.length >= max) return { selected, blocked: 'max' };
  return { selected: [...selected, seat.label], blocked: null };
}

export function totalFor(price: number, count: number): number {
  return (Math.round(price * 100) * count) / 100;
}

export function allSeats(map: SeatMap): SeatCell[] {
  return map.decks.flatMap((d) => d.rows.flatMap((r) => r.seats));
}

export function pruneSelection(
  selected: string[],
  map: SeatMap,
): { selected: string[]; removed: string[] } {
  const free = new Set(
    allSeats(map).filter((s) => s.status === 'AVAILABLE').map((s) => s.label),
  );
  return {
    selected: selected.filter((l) => free.has(l)),
    removed: selected.filter((l) => !free.has(l)),
  };
}