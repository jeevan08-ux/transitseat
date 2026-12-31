import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../core/api.service';
import { TripSearchQuery, TripSearchResult, TripStops  } from './trip.models';


import { paramsFromQuery } from './trip-query';

export function toQueryString(query: TripSearchQuery): string {
  const text = new URLSearchParams(paramsFromQuery(query)).toString();
  return text ? `?${text}` : '';
}

@Injectable({ providedIn: 'root' })
export class TripService {
  private api = inject(ApiService);

  search(query: TripSearchQuery): Observable<TripSearchResult> {
    return this.api.get<TripSearchResult>(`/trips${toQueryString(query)}`);
  }

  stops(tripId: number): Observable<TripStops> {
    return this.api.get<TripStops>(`/trips/${tripId}/stops`);
  }
}