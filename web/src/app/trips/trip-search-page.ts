import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, catchError, map, of, switchMap, tap } from 'rxjs';
import { errorMessage } from '../core/api-error';
import { MAX_DAYS_AHEAD, istDateOffset, istToday } from './trip-format';
import { TripCard } from './trip-card';
import { differentCities, paramsFromQuery, queryFromParams } from './trip-query';
import { BusType, TripSearchQuery, TripSearchResult, TripSort } from './trip.models';
import { TripService } from './trip.service';

interface Outcome {
  result: TripSearchResult | null;
  error: string | null;
}

@Component({
  selector: 'app-trip-search-page',
  imports: [ReactiveFormsModule, TripCard],
  templateUrl: './trip-search-page.html',
})
export class TripSearchPage {
  private fb = inject(NonNullableFormBuilder);
  private trips = inject(TripService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  readonly minDate = istToday();
  readonly maxDate = istDateOffset(MAX_DAYS_AHEAD);

  form = this.fb.group(
    {
      from: ['', Validators.required],
      to: ['', Validators.required],
      date: [this.minDate, Validators.required],
      busType: ['' as '' | BusType],
      sort: ['departure' as TripSort],
    },
    { validators: differentCities },
  );

  status = signal<'idle' | 'loading' | 'error' | 'done'>('idle');
  errorText = signal('');
  result = signal<TripSearchResult | null>(null);

  private current: TripSearchQuery | null = null;

  constructor() {
    this.route.queryParamMap
      .pipe(
        map((params) => queryFromParams((key) => params.get(key))),
        tap((query) => this.showQuery(query)),
        switchMap((query): Observable<Outcome | null> =>
          query
            ? this.trips.search(query).pipe(
                map((result): Outcome => ({ result, error: null })),
                catchError((err): Observable<Outcome> =>
                  of({ result: null, error: errorMessage(err) }),
                ),
              )
            : of(null),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((outcome) => {
        if (!outcome) return;
        if (outcome.error !== null) {
          this.errorText.set(outcome.error);
          this.status.set('error');
        } else {
          this.result.set(outcome.result);
          this.status.set('done');
        }
      });
  }

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    await this.navigate({
      from: v.from.trim(),
      to: v.to.trim(),
      date: v.date,
      busType: v.busType || undefined,
      sort: v.sort,
    });
  }

  async goToPage(page: number): Promise<void> {
    if (!this.current) return;
    await this.navigate({ ...this.current, page: page > 1 ? page : undefined });
  }

  private navigate(query: TripSearchQuery): Promise<boolean> {
    return this.router.navigate([], {
      relativeTo: this.route,
      queryParams: paramsFromQuery(query),
    });
  }

  private showQuery(query: TripSearchQuery | null): void {
    this.current = query;
    if (!query) {
      this.status.set('idle');
      this.result.set(null);
      return;
    }
    this.form.patchValue({
      from: query.from,
      to: query.to,
      date: query.date,
      busType: query.busType ?? '',
      sort: query.sort ?? 'departure',
    });
    this.status.set('loading');
  }
}