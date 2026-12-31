import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController,provideHttpClientTesting,} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '../core/api.service';
import { TripSeats } from './seat.models';
import { SeatService } from './seat.service';

const response: TripSeats = {
  trip: {
    id: 7,
    originCity: 'Coimbatore',
    destinationCity: 'Chennai',
    departureAt: '2026-12-20T16:30:00Z',
    arrivalAt: '2026-12-21T02:30:00Z',
    busName: 'Kovai Express',
    busType: 'SEATER',
    price: 750,
    availableSeats: 1,
  },
  seatMap: {
    decks: [
      {
        deck: 'LOWER',
        rows: [
          { rowNo: 1, seats: [{ label: '1A', colNo: 1, status: 'AVAILABLE', aisleBefore: false }] },
        ],
      },
    ],
    totalSeats: 1,
    availableSeats: 1,
  },
};

function setup() {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting()],
  });
  return {
    service: TestBed.inject(SeatService),
    http: TestBed.inject(HttpTestingController),
  };
}

describe('SeatService', () => {
  it('loads the trip and its seat map', () => {
    const { service, http } = setup();
    let received: TripSeats | undefined;
    service.getSeats(7).subscribe((r) => (received = r));
    http.expectOne(`${API_URL}/trips/7/seats`).flush(response);
    expect(received).toEqual(response);
    http.verify();
  });

  it('passes on an error such as an unknown trip', () => {
    const { service, http } = setup();
    let status = 0;
    service.getSeats(99).subscribe({ error: (e) => (status = e.status) });
    http
      .expectOne(`${API_URL}/trips/99/seats`)
      .flush({ message: 'Trip not found' }, { status: 404, statusText: 'Not Found' });
    expect(status).toBe(404);
    http.verify();
  });
});