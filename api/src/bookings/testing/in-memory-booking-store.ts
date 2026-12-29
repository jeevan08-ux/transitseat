import { BookingRecord,BookingStore,HoldResult,NewHeldBooking,TripInfo,} from '../booking-store';

interface SeatState {
  status: 'AVAILABLE' | 'HELD' | 'BOOKED';
  bookingId: number | null;
}

const copy = (b: BookingRecord): BookingRecord => ({
  ...b,
  passengers: b.passengers.map((p) => ({ ...p })),
});

export class InMemoryBookingStore extends BookingStore {
  private trips = new Map<number, TripInfo>();
  private seats = new Map<number, Map<string, SeatState>>();
  private bookings = new Map<number, BookingRecord>();
  private nextId = 1;

  addTrip(trip: TripInfo, seatLabels: string[]): void {
    this.trips.set(trip.id, { ...trip });
    const seatMap = new Map<string, SeatState>();
    for (const label of seatLabels) {
      seatMap.set(label, { status: 'AVAILABLE', bookingId: null });
    }
    this.seats.set(trip.id, seatMap);
  }

  async findTrip(tripId: number): Promise<TripInfo | null> {
    const trip = this.trips.get(tripId);
    return trip ? { ...trip } : null;
  }

  async createHeldBooking(input: NewHeldBooking): Promise<HoldResult> {
    const seats = this.seats.get(input.tripId);
    const labels = input.passengers.map((p) => p.seatLabel);
    const unavailable = labels.filter((label) => {
      const seat = seats?.get(label);
      return !seat || !this.isFree(seat, input.now);
    });
    if (!seats || unavailable.length > 0) {
      return { status: 'unavailable', seatLabels: unavailable };
    }

    const stale = new Set<number>();
    for (const label of labels) {
      const seat = seats.get(label)!;
      if (seat.status === 'HELD' && seat.bookingId !== null) {
        stale.add(seat.bookingId);
      }
    }
    for (const id of stale) this.expireBooking(this.mustGet(id));

    const booking: BookingRecord = {
      id: this.nextId++,
      reference: input.reference,
      userId: input.userId,
      tripId: input.tripId,
      boardingStopId: input.boardingStopId,
      droppingStopId: input.droppingStopId,
      status: 'HELD',
      totalAmount: input.totalAmount,
      refundAmount: null,
      contactEmail: input.contactEmail,
      contactPhone: input.contactPhone,
      holdExpiresAt: input.holdExpiresAt,
      confirmedAt: null,
      cancelledAt: null,
      passengers: input.passengers.map((p) => ({ ...p })),
    };
    this.bookings.set(booking.id, booking);
    for (const label of labels) {
      seats.set(label, { status: 'HELD', bookingId: booking.id });
    }
    return { status: 'ok', booking: copy(booking) };
  }

  async findBooking(id: number): Promise<BookingRecord | null> {
    const booking = this.bookings.get(id);
    return booking ? copy(booking) : null;
  }

  async markConfirmed(id: number, now: Date): Promise<BookingRecord> {
    const booking = this.mustGet(id);
    booking.status = 'CONFIRMED';
    booking.confirmedAt = now;
    const seats = this.seats.get(booking.tripId)!;
    for (const p of booking.passengers) {
      seats.set(p.seatLabel, { status: 'BOOKED', bookingId: booking.id });
    }
    return copy(booking);
  }

  async markCancelled(
    id: number,
    refundAmount: number,
    now: Date,
  ): Promise<BookingRecord> {
    const booking = this.mustGet(id);
    booking.status = 'CANCELLED';
    booking.refundAmount = refundAmount;
    booking.cancelledAt = now;
    this.releaseSeats(booking);
    return copy(booking);
  }

  async expireHolds(now: Date): Promise<number> {
    let count = 0;
    for (const booking of this.bookings.values()) {
      if (
        booking.status === 'HELD' &&
        booking.holdExpiresAt !== null &&
        booking.holdExpiresAt <= now
      ) {
        this.expireBooking(booking);
        count++;
      }
    }
    return count;
  }

  private isFree(seat: SeatState, now: Date): boolean {
    if (seat.status === 'AVAILABLE') return true;
    if (seat.status === 'BOOKED' || seat.bookingId === null) return false;
    const booking = this.bookings.get(seat.bookingId);
    return (
      !!booking &&
      booking.status === 'HELD' &&
      booking.holdExpiresAt !== null &&
      booking.holdExpiresAt <= now
    );
  }

  private expireBooking(booking: BookingRecord): void {
    booking.status = 'EXPIRED';
    this.releaseSeats(booking);
  }

  private releaseSeats(booking: BookingRecord): void {
    const seats = this.seats.get(booking.tripId)!;
    for (const p of booking.passengers) {
      const seat = seats.get(p.seatLabel);
      if (seat && seat.bookingId === booking.id) {
        seats.set(p.seatLabel, { status: 'AVAILABLE', bookingId: null });
      }
    }
  }

  private mustGet(id: number): BookingRecord {
    const booking = this.bookings.get(id);
    if (!booking) throw new Error(`Booking ${id} not found`);
    return booking;
  }
}