import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, Subject, catchError, map, of, startWith, switchMap, tap } from 'rxjs';
import { errorMessage } from '../core/api-error';
import { TripCard } from '../trips/trip-card';
import { formatRupees } from '../trips/trip-format';
import { SeatGrid } from './seat-grid';
import { MAX_SEATS, pruneSelection, toggleSeat, totalFor } from './seat-selection';
import { SeatCell, TripSeats } from './seat.models';
import { SeatService } from './seat.service';

interface Outcome {
  data: TripSeats | null;
  error: string | null;
}

@Component({
  selector: 'app-seat-map-page',
  imports: [RouterLink, TripCard, SeatGrid],
  templateUrl: './seat-map-page.html',
})
export class SeatMapPage {
  private route = inject(ActivatedRoute);
  private seats = inject(SeatService);
  private refresh$ = new Subject<void>();

  protected readonly maxSeats = MAX_SEATS;
  status = signal<'loading' | 'error' | 'done'>('loading');
  errorText = signal('');
  data = signal<TripSeats | null>(null);
  selected = signal<string[]>([]);
  notice = signal('');

  protected totalText = computed(() => {
    const d = this.data();
    return d ? formatRupees(totalFor(d.trip.price, this.selected().length)) : '';
  });

  constructor() {
    this.route.paramMap
      .pipe(
        map((params) => Number(params.get('id'))),
        tap(() => {
          this.data.set(null);
          this.selected.set([]);
          this.notice.set('');
          this.status.set('loading');
        }),
        switchMap((id) =>
          this.refresh$.pipe(
            startWith(undefined),
            map(() => id),
          ),
        ),
        switchMap((id) => this.load(id)),
        takeUntilDestroyed(),
      )
      .subscribe((outcome) => this.apply(outcome));
  }

  onSeat(seat: SeatCell): void {
    const result = toggleSeat(this.selected(), seat);
    this.selected.set(result.selected);
    this.notice.set(
      result.blocked === 'max'
        ? `You can select up to ${MAX_SEATS} seats.`
        : result.blocked === 'unavailable'
          ? 'That seat is not available.'
          : '',
    );
  }

  refresh(): void {
    this.refresh$.next();
  }

  private load(id: number): Observable<Outcome> {
    if (!Number.isInteger(id) || id < 1) {
      return of({ data: null, error: 'Trip not found' });
    }
    return this.seats.getSeats(id).pipe(
      map((data): Outcome => ({ data, error: null })),
      catchError((err): Observable<Outcome> =>
        of({ data: null, error: errorMessage(err) }),
      ),
    );
  }

  private apply(outcome: Outcome): void {
    if (outcome.data) {
      const { selected, removed } = pruneSelection(
        this.selected(),
        outcome.data.seatMap,
      );
      this.data.set(outcome.data);
      this.selected.set(selected);
      this.notice.set(
        removed.length
          ? `${removed.join(', ')} ${removed.length === 1 ? 'was' : 'were'} just taken and removed from your selection.`
          : '',
      );
      this.status.set('done');
    } else if (this.data()) {
      this.notice.set(outcome.error ?? 'Could not refresh the seats.');
    } else {
      this.errorText.set(outcome.error ?? 'Something went wrong.');
      this.status.set('error');
    }
  }
}