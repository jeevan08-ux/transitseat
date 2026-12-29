export type BookingStatus = 'HELD' | 'CONFIRMED' | 'CANCELLED' | 'EXPIRED';
export type Gender = 'MALE' | 'FEMALE' | 'OTHER';

export interface TripInfo {
  id: number;
  departureAt: Date;
  price: number;
  status: 'SCHEDULED' | 'CANCELLED' | 'COMPLETED';
}

export interface PassengerRecord {
  seatLabel: string;
  name: string;
  age: number;
  gender: Gender;
}

export interface BookingRecord {
  id: number;
  reference: string;
  userId: number;
  tripId: number;
  boardingStopId: number;
  droppingStopId: number;
  status: BookingStatus;
  totalAmount: number;
  refundAmount: number | null;
  contactEmail: string;
  contactPhone: string;
  holdExpiresAt: Date | null;
  confirmedAt: Date | null;
  cancelledAt: Date | null;
  passengers: PassengerRecord[];
}

export interface NewHeldBooking {
  reference: string;
  userId: number;
  tripId: number;
  boardingStopId: number;
  droppingStopId: number;
  totalAmount: number;
  contactEmail: string;
  contactPhone: string;
  holdExpiresAt: Date;
  passengers: PassengerRecord[];
  now: Date;
}

export type HoldResult =
  | { status: 'ok'; booking: BookingRecord }
  | { status: 'unavailable'; seatLabels: string[] };

export abstract class BookingStore {
  abstract findTrip(tripId: number): Promise<TripInfo | null>;

  abstract createHeldBooking(input: NewHeldBooking): Promise<HoldResult>;

  abstract findBooking(id: number): Promise<BookingRecord | null>;
  abstract markConfirmed(id: number, now: Date): Promise<BookingRecord>;
  abstract markCancelled(
    id: number,
    refundAmount: number,
    now: Date,
  ): Promise<BookingRecord>;
  abstract expireHolds(now: Date): Promise<number>;
}