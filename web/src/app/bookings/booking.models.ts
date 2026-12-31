export type Gender = 'MALE' | 'FEMALE' | 'OTHER';
export type BookingStatus = 'HELD' | 'CONFIRMED' | 'CANCELLED' | 'EXPIRED';

export interface PassengerInput {
  seatLabel: string;
  name: string;
  age: number;
  gender: Gender;
}

export interface CreateBookingBody {
  tripId: number;
  boardingStopId: number;
  droppingStopId: number;
  passengers: PassengerInput[];
  contactEmail: string;
  contactPhone: string;
}

export interface Booking {
  id: number;
  reference: string;
  tripId: number;
  status: BookingStatus;
  totalAmount: number;
  refundAmount: number | null;
  contactEmail: string;
  contactPhone: string;
  holdExpiresAt: string | null;
  confirmedAt: string | null;
  cancelledAt: string | null;
  passengers: PassengerInput[];
}