import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../core/api.service';
import { TripSearchQuery, TripSearchResult } from './trip.models';

export function toQueryString(query: TripSearchQuery): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    const text = String(value).trim();
    if (text !== '') params.set(key, text);
  }
  const text = params.toString();
  return text ? `?${text}` : '';
}

@Injectable({ providedIn: 'root' })
export class TripService {
  private api = inject(ApiService);

  search(query: TripSearchQuery): Observable<TripSearchResult> {
    return this.api.get<TripSearchResult>(`/trips${toQueryString(query)}`);
  }
}