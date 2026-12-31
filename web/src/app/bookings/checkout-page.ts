import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, catchError, forkJoin, map, of } from 'rxjs';
import { errorMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { pruneSelection, totalFor } from '../seats/seat-selection';
import { TripSeats } from '../seats/seat.models';
import { SeatService } from '../seats/seat.service';
import { TripCard } from '../trips/trip-card';
import { formatRupees } from '../trips/trip-format';
import { TripStops } from '../trips/trip.models';
import { TripService } from '../trips/trip.service';
import { Booking, Gender } from './booking.models';
import { BookingService } from './booking.service';
import {
  INDIAN_MOBILE,
  buildBookingBody,
  formatCountdown,
  parseSeatsParam,
  secondsLeft,
} from './checkout';
import { CLOCK } from './clock';

interface Loaded {
  tripSeats: TripSeats;
  stops: TripStops;
  seats: string[];
}

type Outcome =
  | { kind: 'ok'; data: Loaded }
  | { kind: 'error'; message: string };

function passengerGroup(fb: NonNullableFormBuilder) {
  return fb.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    age: [
      '',
      [Validators.required, Validators.pattern(/^\d{1,3}$/), Validators.min(1), Validators.max(120)],
    ],
    gender: ['' as Gender, Validators.required],
  });
}
type PassengerGroup = ReturnType<typeof passengerGroup>;

@Component({
  selector: 'app-checkout-page',
  imports: [ReactiveFormsModule, RouterLink, TripCard],
  templateUrl: './checkout-page.html',
})
export class CheckoutPage {
  private fb = inject(NonNullableFormBuilder);
  private route = inject(ActivatedRoute);
  private auth = inject(AuthService);
  private seatService = inject(SeatService);
  private tripService = inject(TripService);
  private bookings = inject(BookingService);
  private clock = inject(CLOCK);

  passengers = this.fb.array<PassengerGroup>([]);
  form = this.fb.group({
    boardingStopId: ['', Validators.required],
    droppingStopId: ['', Validators.required],
    contactEmail: [
      this.auth.user()?.email ?? '',
      [Validators.required, Validators.email],
    ],
    contactPhone: ['', [Validators.required, Validators.pattern(INDIAN_MOBILE)]],
    passengers: this.passengers,
  });

  status = signal<'loading' | 'error' | 'form' | 'held' | 'confirmed'>('loading');
  errorText = signal('');
  formError = signal('');
  submitting = signal(false);
  data = signal<Loaded | null>(null);
  booking = signal<Booking | null>(null);
  now = signal(this.clock());

  backLink: (string | number)[] = ['/'];

  protected remaining = computed(() =>
    secondsLeft(this.booking()?.holdExpiresAt ?? null, this.now()),
  );
  protected countdown = computed(() => formatCountdown(this.remaining()));
  protected expired = computed(
    () => this.status() === 'held' && this.remaining() === 0,
  );
  protected totalText = computed(() => {
    const booking = this.booking();
    if (booking) return formatRupees(booking.totalAmount);
    const d = this.data();
    return d ? formatRupees(totalFor(d.tripSeats.trip.price, d.seats.length)) : '';
  });

  constructor() {
    const timer = setInterval(() => this.tick(), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));

    const id = Number(this.route.snapshot.paramMap.get('id'));
    const seats = parseSeatsParam(this.route.snapshot.queryParamMap.get('seats'));
    if (!Number.isInteger(id) || id < 1 || !seats) {
      this.errorText.set('Choose your seats first.');
      this.status.set('error');
      return;
    }

    this.backLink = ['/trips', id];
    this.load(id, seats)
      .pipe(takeUntilDestroyed())
      .subscribe((outcome) => this.apply(outcome));
  }

  tick(): void {
    this.now.set(this.clock());
  }

  submit(): void {
    const d = this.data();
    if (!d || this.submitting()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.formError.set('');
    const body = buildBookingBody(d.tripSeats.trip.id, d.seats, this.form.getRawValue());
    this.bookings.hold(body).subscribe({
      next: (booking) => {
        this.booking.set(booking);
        this.tick();
        this.status.set('held');
        this.submitting.set(false);
      },
      error: (err) => {
        this.formError.set(errorMessage(err));
        this.submitting.set(false);
      },
    });
  }

  pay(): void {
    const booking = this.booking();
    if (!booking || this.submitting() || this.expired()) return;
    this.submitting.set(true);
    this.formError.set('');
    this.bookings.confirm(booking.id).subscribe({
      next: (confirmed) => {
        this.booking.set(confirmed);
        this.status.set('confirmed');
        this.submitting.set(false);
      },
      error: (err) => {
        this.formError.set(errorMessage(err));
        this.submitting.set(false);
      },
    });
  }

  private load(id: number, seats: string[]): Observable<Outcome> {
    return forkJoin({
      tripSeats: this.seatService.getSeats(id),
      stops: this.tripService.stops(id),
    }).pipe(
      map(({ tripSeats, stops }): Outcome => {
        const { removed } = pruneSelection(seats, tripSeats.seatMap);
        if (removed.length > 0) {
          return {
            kind: 'error',
            message: `${removed.join(', ')} ${removed.length === 1 ? 'is' : 'are'} no longer available. Please choose your seats again.`,
          };
        }
        return { kind: 'ok', data: { tripSeats, stops, seats } };
      }),
      catchError((err): Observable<Outcome> =>
        of({ kind: 'error', message: errorMessage(err) }),
      ),
    );
  }

  private apply(outcome: Outcome): void {
    if (outcome.kind === 'error') {
      this.errorText.set(outcome.message);
      this.status.set('error');
      return;
    }
    for (let i = 0; i < outcome.data.seats.length; i++) {
      this.passengers.push(passengerGroup(this.fb));
    }
    this.data.set(outcome.data);
    this.status.set('form');
  }
}