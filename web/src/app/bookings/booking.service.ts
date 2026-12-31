import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../core/api.service';
import { Booking, CreateBookingBody } from './booking.models';

@Injectable({ providedIn: 'root' })
export class BookingService {
  private api = inject(ApiService);

  hold(body: CreateBookingBody): Observable<Booking> {
    return this.api.post<Booking>('/bookings', body);
  }

  confirm(id: number): Observable<Booking> {
    return this.api.post<Booking>(`/bookings/${id}/confirm`, {});
  }
}