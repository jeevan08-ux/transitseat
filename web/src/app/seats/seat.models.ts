import { TripSummary } from '../trips/trip.models';

export type SeatStatus = 'AVAILABLE' | 'HELD' | 'BOOKED';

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

export interface TripSeats {
  trip: TripSummary;
  seatMap: SeatMap;
}