import { BadRequestException,ConflictException,Injectable,NotFoundException,} from '@nestjs/common';
import { generateBookingReference } from './booking-reference';
import { BookingRecord, BookingStore } from './booking-store';
import { CreateBookingDto } from './dto/create-booking.dto';
import { getHoldExpiry, isHoldExpired } from './hold';
import { calculateTotal } from './pricing';
import { calculateRefund } from './refund';
import { normalizeSeatLabels } from './seat-selection';

@Injectable()
export class BookingService {
  constructor(private readonly store: BookingStore) {}

  async hold(
    userId: number,
    dto: CreateBookingDto,
    now: Date = new Date(),
  ): Promise<BookingRecord> {
    const trip = await this.store.findTrip(dto.tripId);
    if (!trip) throw new NotFoundException('Trip not found');
    if (trip.status !== 'SCHEDULED' || trip.departureAt <= now) {
      throw new BadRequestException('This trip is no longer open for booking');
    }

    const labels = normalizeSeatLabels(dto.passengers.map((p) => p.seatLabel));
    const result = await this.store.createHeldBooking({
      reference: generateBookingReference(),
      userId,
      tripId: trip.id,
      boardingStopId: dto.boardingStopId,
      droppingStopId: dto.droppingStopId,
      totalAmount: calculateTotal(trip.price, labels.length),
      contactEmail: dto.contactEmail,
      contactPhone: dto.contactPhone,
      holdExpiresAt: getHoldExpiry(now),
      passengers: dto.passengers.map((p, i) => ({
        seatLabel: labels[i],
        name: p.name.trim(),
        age: p.age,
        gender: p.gender,
      })),
      now,
    });

    if (result.status === 'unavailable') {
      throw new ConflictException(
        `Seat not available: ${result.seatLabels.join(', ')}`,
      );
    }
    return result.booking;
  }

  async confirm(
    userId: number,
    bookingId: number,
    now: Date = new Date(),
  ): Promise<BookingRecord> {
    const booking = await this.ownedBooking(userId, bookingId);
    if (booking.status === 'CONFIRMED') return booking;
    if (booking.status === 'CANCELLED') {
      throw new ConflictException('Booking is cancelled');
    }
    if (
      booking.status !== 'HELD' ||
      isHoldExpired(booking.holdExpiresAt, now)
    ) {
      throw new ConflictException('The seat hold has expired');
    }
    return this.store.markConfirmed(booking.id, now);
  }

  async cancel(
    userId: number,
    bookingId: number,
    now: Date = new Date(),
  ): Promise<BookingRecord> {
    const booking = await this.ownedBooking(userId, bookingId);
    if (booking.status !== 'CONFIRMED') {
      throw new ConflictException('Only confirmed bookings can be cancelled');
    }
    const trip = await this.store.findTrip(booking.tripId);
    if (!trip) throw new NotFoundException('Trip not found');
    if (trip.departureAt <= now) {
      throw new BadRequestException('This trip has already departed');
    }
    const refund = calculateRefund(booking.totalAmount, trip.departureAt, now);
    return this.store.markCancelled(booking.id, refund, now);
  }

  expireHolds(now: Date = new Date()): Promise<number> {
    return this.store.expireHolds(now);
  }

  private async ownedBooking(
    userId: number,
    bookingId: number,
  ): Promise<BookingRecord> {
    const booking = await this.store.findBooking(bookingId);
    if (!booking || booking.userId !== userId) {
      throw new NotFoundException('Booking not found');
    }
    return booking;
  }
}