import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Observable, of, throwError } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { SeatMap, SeatStatus, TripSeats } from '../seats/seat.models';
import { SeatService } from '../seats/seat.service';
import { TripStops, TripSummary } from '../trips/trip.models';
import { TripService } from '../trips/trip.service';
import { Booking, CreateBookingBody } from './booking.models';
import { BookingService } from './booking.service';
import { CheckoutPage } from './checkout-page';
import { CLOCK } from './clock';

const start = Date.parse('2026-12-16T05:00:00.000Z');

const trip: TripSummary = {
  id: 7,
  originCity: 'Coimbatore',
  destinationCity: 'Chennai',
  departureAt: '2026-12-20T16:30:00Z',
  arrivalAt: '2026-12-21T02:30:00Z',
  busName: 'Kovai Express',
  busType: 'SEATER',
  price: 750,
  availableSeats: 3,
};

const seatsOf = (cells: [string, SeatStatus][]): TripSeats => {
  const seatMap: SeatMap = {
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
  };
  return { trip, seatMap };
};

const allFree = seatsOf([['1A', 'AVAILABLE'], ['1B', 'AVAILABLE'], ['1C', 'AVAILABLE']]);

const stops: TripStops = {
  boarding: [{ id: 2, name: 'Gandhipuram', offsetMinutes: -30 }],
  dropping: [{ id: 3, name: 'Koyambedu', offsetMinutes: 0 }],
};

const heldFor = (body: CreateBookingBody): Booking => ({
  id: 7,
  reference: 'TSK7M2Q9XB',
  tripId: body.tripId,
  status: 'HELD',
  totalAmount: 750 * body.passengers.length,
  refundAmount: null,
  contactEmail: body.contactEmail,
  contactPhone: body.contactPhone,
  holdExpiresAt: new Date(start + 600_000).toISOString(),
  confirmedAt: null,
  cancelledAt: null,
  passengers: body.passengers,
});

class FakeSeatService {
  calls: number[] = [];
  response: Observable<TripSeats> = of(allFree);

  getSeats(id: number) {
    this.calls.push(id);
    return this.response;
  }
}

class FakeTripService {
  stops() {
    return of(stops);
  }
}

class FakeBookingService {
  holds: CreateBookingBody[] = [];
  confirms: number[] = [];
  holdResponse?: Observable<Booking>;
  private last?: Booking;

  hold(body: CreateBookingBody) {
    this.holds.push(body);
    this.last = heldFor(body);
    return this.holdResponse ?? of(this.last);
  }

  confirm(id: number) {
    this.confirms.push(id);
    return of({ ...this.last!, status: 'CONFIRMED' as const });
  }
}

interface Options {
  seats?: Observable<TripSeats>;
  hold?: Observable<Booking>;
}

async function open(url: string, options: Options = {}) {
  const seatService = new FakeSeatService();
  const bookings = new FakeBookingService();
  if (options.seats) seatService.response = options.seats;
  if (options.hold) bookings.holdResponse = options.hold;
  const clock = { now: start };

  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'trips/:id/checkout', component: CheckoutPage }]),
      { provide: SeatService, useValue: seatService },
      { provide: TripService, useValue: new FakeTripService() },
      { provide: BookingService, useValue: bookings },
      {
        provide: AuthService,
        useValue: {
          user: () => ({ id: 1, email: 'asha@example.com', name: 'Asha', role: 'CUSTOMER' }),
        },
      },
      { provide: CLOCK, useValue: () => clock.now },
    ],
  });

  const harness = await RouterTestingHarness.create();
  const page = await harness.navigateByUrl(url, CheckoutPage);
  harness.detectChanges();

  const root = () => harness.routeNativeElement as HTMLElement;
  const text = () => root().textContent ?? '';
  const payButton = () =>
    [...root().querySelectorAll<HTMLButtonElement>('button')].find((b) =>
      b.textContent?.includes('Pay'),
    );
  const fillForm = () => {
    page.form.patchValue({
      boardingStopId: '2',
      droppingStopId: '3',
      contactPhone: '9876543210',
    });
    page.passengers.at(0).patchValue({ name: 'Asha', age: '28', gender: 'FEMALE' });
    page.passengers.at(1).patchValue({ name: 'Ravi', age: '31', gender: 'MALE' });
    harness.detectChanges();
  };
  const moveClock = (ms: number) => {
    clock.now = start + ms;
    page.tick();
    harness.detectChanges();
  };
  return { seatService, bookings, page, harness, root, text, payButton, fillForm, moveClock };
}

const url = '/trips/7/checkout?seats=1A,1B';

describe('CheckoutPage', () => {
  it('asks the user to choose seats first, without calling the API', async () => {
    const { seatService, text } = await open('/trips/7/checkout');
    expect(seatService.calls).toHaveLength(0);
    expect(text()).toContain('Choose your seats first');
  });

  it('refuses seats that are not valid seat labels', async () => {
    const { seatService, text } = await open('/trips/7/checkout?seats=9Z');
    expect(seatService.calls).toHaveLength(0);
    expect(text()).toContain('Choose your seats first');
  });

  it('shows a passenger block per seat, the total and the prefilled email', async () => {
    const { page, text } = await open(url);
    expect(text()).toContain('Seat 1A');
    expect(text()).toContain('Seat 1B');
    expect(text()).toContain('₹1,500');
    expect(page.passengers.length).toBe(2);
    expect(page.form.controls.contactEmail.value).toBe('asha@example.com');
  });

  it('refuses a seat that is no longer available and shows no form', async () => {
    const taken = seatsOf([['1A', 'AVAILABLE'], ['1B', 'BOOKED'], ['1C', 'AVAILABLE']]);
    const { bookings, root, text } = await open(url, { seats: of(taken) });
    expect(text()).toContain('1B is no longer available');
    expect(root().querySelector('form')).toBeNull();
    expect(bookings.holds).toHaveLength(0);
  });

  it('does not hold the seats until the form is valid', async () => {
    const { bookings, page, harness, text } = await open(url);
    page.submit();
    harness.detectChanges();
    expect(bookings.holds).toHaveLength(0);
    expect(text()).toContain('Enter a 10 digit Indian mobile number.');
  });

  it('holds the seats with each passenger in their own seat', async () => {
    const { bookings, page, harness, fillForm, text } = await open(url);
    fillForm();
    page.submit();
    harness.detectChanges();
    expect(bookings.holds[0]).toEqual({
      tripId: 7,
      boardingStopId: 2,
      droppingStopId: 3,
      passengers: [
        { seatLabel: '1A', name: 'Asha', age: 28, gender: 'FEMALE' },
        { seatLabel: '1B', name: 'Ravi', age: 31, gender: 'MALE' },
      ],
      contactEmail: 'asha@example.com',
      contactPhone: '9876543210',
    });
    expect(text()).toContain('10:00');
  });

  it('counts down and then says the hold has expired', async () => {
    const { page, harness, fillForm, moveClock, payButton, text } = await open(url);
    fillForm();
    page.submit();
    harness.detectChanges();

    moveClock(90_000);
    expect(text()).toContain('08:30');
    expect(payButton()).toBeDefined();

    moveClock(600_000);
    expect(text()).toContain('hold has expired');
    expect(payButton()).toBeUndefined();
  });

  it('confirms the booking with the mock payment', async () => {
    const { bookings, page, harness, fillForm, text } = await open(url);
    fillForm();
    page.submit();
    harness.detectChanges();
    page.pay();
    harness.detectChanges();
    expect(bookings.confirms).toEqual([7]);
    expect(text()).toContain('Booking confirmed');
    expect(text()).toContain('TSK7M2Q9XB');
  });

  it("shows the API's message when someone took a seat in the meantime", async () => {
    const conflict = throwError(
      () =>
        new HttpErrorResponse({
          status: 409,
          error: { message: 'Seat not available: 1A' },
        }),
    );
    const { page, harness, root, fillForm, text } = await open(url, { hold: conflict });
    fillForm();
    page.submit();
    harness.detectChanges();
    expect(text()).toContain('Seat not available: 1A');
    expect(root().querySelector('form')).not.toBeNull();
  });

  it('does not try to pay once the hold has run out', async () => {
    const { bookings, page, harness, fillForm, moveClock } = await open(url);
    fillForm();
    page.submit();
    harness.detectChanges();
    moveClock(600_000);
    page.pay();
    expect(bookings.confirms).toHaveLength(0);
  });
});