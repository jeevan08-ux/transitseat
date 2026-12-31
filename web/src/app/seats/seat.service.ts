import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../core/api.service';
import { TripSeats } from './seat.models';

@Injectable({ providedIn: 'root' })
export class SeatService {
  private api = inject(ApiService);

  getSeats(tripId: number): Observable<TripSeats> {
    return this.api.get<TripSeats>(`/trips/${tripId}/seats`);
  }
}