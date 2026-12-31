import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController,provideHttpClientTesting,} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '../core/api.service';
import { TripSearchResult, TripStops  } from './trip.models';
import { TripService, toQueryString } from './trip.service';

const result: TripSearchResult = {
  items: [
    {
      id: 1,
      originCity: 'Coimbatore',
      destinationCity: 'Chennai',
      departureAt: '2026-12-20T16:30:00Z',
      arrivalAt: '2026-12-21T02:30:00Z',
      busName: 'Kovai Express',
      busType: 'SEATER',
      price: 750,
      availableSeats: 32,
    },
  ],
  meta: { page: 1, pageSize: 10, total: 1, totalPages: 1, hasNext: false, hasPrevious: false },
};

describe('toQueryString', () => {
  it('builds the query from the filled-in values', () => {
    expect(
      toQueryString({
        from: 'Coimbatore',
        to: 'Chennai',
        date: '2026-12-20',
        sort: 'price',
        page: 2,
      }),
    ).toBe('?from=Coimbatore&to=Chennai&date=2026-12-20&sort=price&page=2');
  });

  it('trims values and leaves out empty ones', () => {
    expect(
      toQueryString({
        from: ' Coimbatore ',
        to: 'Chennai',
        date: '2026-12-20',
        busType: undefined,
      }),
    ).toBe('?from=Coimbatore&to=Chennai&date=2026-12-20');
  });

  it('returns nothing when every value is empty', () => {
    expect(toQueryString({ from: ' ', to: '', date: '' })).toBe('');
  });
});

describe('TripService', () => {
  it('searches with the query and returns the page of trips', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const service = TestBed.inject(TripService);
    const http = TestBed.inject(HttpTestingController);

    let received: TripSearchResult | undefined;
    service
      .search({ from: 'Coimbatore', to: 'Chennai', date: '2026-12-20' })
      .subscribe((r) => (received = r));

    http
      .expectOne(`${API_URL}/trips?from=Coimbatore&to=Chennai&date=2026-12-20`)
      .flush(result);
    expect(received).toEqual(result);
    http.verify();
  });

  it('loads the boarding and dropping points of a trip', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const service = TestBed.inject(TripService);
    const http = TestBed.inject(HttpTestingController);
    const stops: TripStops = {
      boarding: [{ id: 2, name: 'Gandhipuram', offsetMinutes: -30 }],
      dropping: [{ id: 3, name: 'Koyambedu', offsetMinutes: 0 }],
    };

    let received: TripStops | undefined;
    service.stops(7).subscribe((s) => (received = s));

    http.expectOne(`${API_URL}/trips/7/stops`).flush(stops);
    expect(received).toEqual(stops);
    http.verify();
  });
});