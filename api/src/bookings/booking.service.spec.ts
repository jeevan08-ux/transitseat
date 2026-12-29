import { BadRequestException,ConflictException,NotFoundException,} from '@nestjs/common';
import { BookingService } from './booking.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { InMemoryBookingStore } from './testing/in-memory-booking-store';

const now = new Date('2026-12-16T05:00:00Z');
const hours = (h: number) => new Date(now.getTime() + h * 3600000);
const minutes = (m: number) => new Date(now.getTime() + m * 60000);

function setup() {
  const store = new InMemoryBookingStore();
  store.addTrip(
    { id: 1, departureAt: hours(48), price: 750, status: 'SCHEDULED' },
    ['1A', '1B', '1C', '1D'],
  );
  store.addTrip(
    { id: 2, departureAt: hours(-1), price: 750, status: 'SCHEDULED' },
    ['1A'],
  );
  store.addTrip(
    { id: 3, departureAt: hours(48), price: 750, status: 'CANCELLED' },
    ['1A'],
  );
  return { store, service: new BookingService(store) };
}

const dto = (labels: string[], tripId = 1): CreateBookingDto => ({
  tripId,
  boardingStopId: 2,
  droppingStopId: 3,
  passengers: labels.map((seatLabel, i) => ({
    seatLabel,
    name: `Passenger ${i + 1}`,
    age: 30,
    gender: 'FEMALE' as const,
  })),
  contactEmail: 'asha@example.com',
  contactPhone: '9876543210',
});

describe('BookingService.hold', () => {
  it('holds the seats, prices them and sets a 10 minute expiry', async () => {
    const { service } = setup();
    const booking = await service.hold(1, dto(['1A', '1B']), now);
    expect(booking.status).toBe('HELD');
    expect(booking.totalAmount).toBe(1500);
    expect(booking.holdExpiresAt?.toISOString()).toBe('2026-12-16T05:10:00.000Z');
    expect(booking.reference).toMatch(/^TS/);
    expect(booking.passengers.map((p) => p.seatLabel)).toEqual(['1A', '1B']);
  });

  it('rejects a seat held by someone else and holds nothing from that request', async () => {
    const { service } = setup();
    await service.hold(1, dto(['1A']), now);
    await expect(service.hold(2, dto(['1A', '1B']), now)).rejects.toThrow(
      ConflictException,
    );
    await expect(service.hold(3, dto(['1B']), now)).resolves.toBeDefined();
  });

  it('lets exactly one of 10 simultaneous requests win the same seat', async () => {
    const { service } = setup();
    const results = await Promise.allSettled(
      Array.from({ length: 10 }, (_, i) => service.hold(i + 1, dto(['1A']), now)),
    );
    const rejected = results.filter(
      (r): r is PromiseRejectedResult => r.status === 'rejected',
    );
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(rejected).toHaveLength(9);
    expect(rejected.every((r) => r.reason instanceof ConflictException)).toBe(true);
  });

  it('lets a seat be held again once its hold expired, before any cleanup runs', async () => {
    const { service, store } = setup();
    const first = await service.hold(1, dto(['1A']), now);
    await expect(service.hold(2, dto(['1A']), minutes(11))).resolves.toBeDefined();
    expect((await store.findBooking(first.id))?.status).toBe('EXPIRED');
  });

  it('rejects a trip that has already departed', async () => {
    const { service } = setup();
    await expect(service.hold(1, dto(['1A'], 2), now)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('rejects a cancelled trip', async () => {
    const { service } = setup();
    await expect(service.hold(1, dto(['1A'], 3), now)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('rejects an unknown trip', async () => {
    const { service } = setup();
    await expect(service.hold(1, dto(['1A'], 99), now)).rejects.toThrow(
      NotFoundException,
    );
  });
});

describe('BookingService.confirm', () => {
  it('confirms in time and keeps the seat taken afterwards', async () => {
    const { service } = setup();
    const held = await service.hold(1, dto(['1A']), now);
    const confirmed = await service.confirm(1, held.id, minutes(5));
    expect(confirmed.status).toBe('CONFIRMED');
    expect(confirmed.confirmedAt).toEqual(minutes(5));
    await expect(service.hold(2, dto(['1A']), minutes(30))).rejects.toThrow(
      ConflictException,
    );
  });

  it('is safe to repeat and does not change the booking', async () => {
    const { service } = setup();
    const held = await service.hold(1, dto(['1A']), now);
    const first = await service.confirm(1, held.id, minutes(5));
    const second = await service.confirm(1, held.id, minutes(6));
    expect(second.confirmedAt).toEqual(first.confirmedAt);
  });

  it('rejects an expired hold', async () => {
    const { service } = setup();
    const held = await service.hold(1, dto(['1A']), now);
    await expect(service.confirm(1, held.id, minutes(11))).rejects.toThrow(
      'expired',
    );
  });

  it("treats another user's booking as not found", async () => {
    const { service } = setup();
    const held = await service.hold(1, dto(['1A']), now);
    await expect(service.confirm(2, held.id, now)).rejects.toThrow(
      NotFoundException,
    );
  });
});

describe('BookingService.cancel', () => {
  it('refunds by the time rule and frees the seats', async () => {
    const { service } = setup();
    const held = await service.hold(1, dto(['1A', '1B']), now);
    await service.confirm(1, held.id, now);
    const cancelled = await service.cancel(1, held.id, now);
    expect(cancelled.status).toBe('CANCELLED');
    expect(cancelled.refundAmount).toBe(1200); 
    await expect(service.hold(2, dto(['1A']), now)).resolves.toBeDefined();
  });

  it('only cancels confirmed bookings', async () => {
    const { service } = setup();
    const held = await service.hold(1, dto(['1A']), now);
    await expect(service.cancel(1, held.id, now)).rejects.toThrow(
      ConflictException,
    );
  });

  it('rejects a cancellation after departure', async () => {
    const { service } = setup();
    const held = await service.hold(1, dto(['1A']), now);
    await service.confirm(1, held.id, now);
    await expect(service.cancel(1, held.id, hours(49))).rejects.toThrow(
      BadRequestException,
    );
  });
});

describe('BookingService.expireHolds', () => {
  it('expires only the holds that ran out and frees their seats', async () => {
    const { service, store } = setup();
    const old = await service.hold(1, dto(['1A']), now);
    await service.hold(2, dto(['1B']), minutes(5));
    const paid = await service.hold(3, dto(['1C']), now);
    await service.confirm(3, paid.id, now);

    expect(await service.expireHolds(minutes(11))).toBe(1);

    expect((await store.findBooking(old.id))?.status).toBe('EXPIRED');
    expect((await store.findBooking(paid.id))?.status).toBe('CONFIRMED');
    await expect(service.hold(4, dto(['1A']), minutes(11))).resolves.toBeDefined();
    await expect(service.hold(4, dto(['1B']), minutes(11))).rejects.toThrow(
      ConflictException,
    );
  });
});