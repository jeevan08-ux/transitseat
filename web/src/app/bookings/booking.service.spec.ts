import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '../core/api.service';
import { Booking, CreateBookingBody } from './booking.models';
import { BookingService } from './booking.service';

const body: CreateBookingBody = {
  tripId: 7,
  boardingStopId: 2,
  droppingStopId: 3,
  passengers: [{ seatLabel: '1A', name: 'Asha', age: 28, gender: 'FEMALE' }],
  contactEmail: 'asha@example.com',
  contactPhone: '9876543210',
};

const held: Booking = {
  id: 7,
  reference: 'TSK7M2Q9XB',
  tripId: 7,
  status: 'HELD',
  totalAmount: 750,
  refundAmount: null,
  contactEmail: 'asha@example.com',
  contactPhone: '9876543210',
  holdExpiresAt: '2026-12-16T05:10:00.000Z',
  confirmedAt: null,
  cancelledAt: null,
  passengers: body.passengers,
};

function setup() {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting()],
  });
  return {
    service: TestBed.inject(BookingService),
    http: TestBed.inject(HttpTestingController),
  };
}

describe('BookingService', () => {
  it('holds the seats by posting the booking', () => {
    const { service, http } = setup();
    let received: Booking | undefined;
    service.hold(body).subscribe((b) => (received = b));

    const req = http.expectOne(`${API_URL}/bookings`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush(held);

    expect(received).toEqual(held);
    http.verify();
  });

  it('confirms a held booking', () => {
    const { service, http } = setup();
    let received: Booking | undefined;
    service.confirm(7).subscribe((b) => (received = b));

    const req = http.expectOne(`${API_URL}/bookings/7/confirm`);
    expect(req.request.method).toBe('POST');
    req.flush({ ...held, status: 'CONFIRMED' });

    expect(received?.status).toBe('CONFIRMED');
    http.verify();
  });

  it('passes on a conflict such as a seat taken by someone else', () => {
    const { service, http } = setup();
    let status = 0;
    service.hold(body).subscribe({ error: (e) => (status = e.status) });

    http
      .expectOne(`${API_URL}/bookings`)
      .flush(
        { message: 'Seat not available: 1A' },
        { status: 409, statusText: 'Conflict' },
      );

    expect(status).toBe(409);
    http.verify();
  });
});