import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Observable, of, throwError } from 'rxjs';
import { TripSummary } from '../trips/trip.models';
import { SeatMap, SeatStatus, TripSeats } from './seat.models';
import { SeatMapPage } from './seat-map-page';
import { SeatService } from './seat.service';

const trip: TripSummary = {
  id: 7,
  originCity: 'Coimbatore',
  destinationCity: 'Chennai',
  departureAt: '2026-12-20T16:30:00Z',
  arrivalAt: '2026-12-21T02:30:00Z',
  busName: 'Kovai Express',
  busType: 'SEATER',
  price: 750,
  availableSeats: 2,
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

class FakeSeatService {
  calls: number[] = [];
  response: Observable<TripSeats> = of(
    seatsOf([['1A', 'AVAILABLE'], ['1B', 'AVAILABLE']]),
  );

  getSeats(id: number) {
    this.calls.push(id);
    return this.response;
  }
}

async function open(url: string, response?: Observable<TripSeats>) {
  const fake = new FakeSeatService();
  if (response) fake.response = response;
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'trips/:id', component: SeatMapPage }]),
      { provide: SeatService, useValue: fake },
    ],
  });
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url, SeatMapPage);
  harness.detectChanges();

  const root = () => harness.routeNativeElement as HTMLElement;
  const text = () => root().textContent ?? '';
  const seat = (label: string) =>
    root().querySelector<HTMLButtonElement>(`button[aria-label^="Seat ${label},"]`);
  const click = (el: HTMLElement | null | undefined) => {
    el?.click();
    harness.detectChanges();
  };
  const refreshButton = () =>
    [...root().querySelectorAll<HTMLButtonElement>('button')].find((b) =>
      b.textContent?.includes('Refresh'),
    );
  return { fake, text, seat, click, refreshButton, root  };
}

describe('SeatMapPage', () => {
  it('loads the trip from the address and draws its seats', async () => {
    const { fake, text, seat } = await open('/trips/7');
    expect(fake.calls).toEqual([7]);
    expect(text()).toContain('Kovai Express');
    expect(seat('1A')).not.toBeNull();
    expect(seat('1B')).not.toBeNull();
  });

  it('adds up the price of the chosen seats', async () => {
    const { text, seat, click } = await open('/trips/7');
    click(seat('1A'));
    click(seat('1B'));
    expect(text()).toContain('2 of 6 seats selected');
    expect(text()).toContain('1A, 1B');
    expect(text()).toContain('₹1,500');
  });

  it('stops at six seats and says why', async () => {
    const labels = ['1A', '1B', '1C', '1D', '2A', '2B', '2C', '2D'];
    const { text, seat, click } = await open(
      '/trips/7',
      of(seatsOf(labels.map((l): [string, SeatStatus] => [l, 'AVAILABLE']))),
    );
    for (const label of labels.slice(0, 7)) click(seat(label));
    expect(text()).toContain('6 of 6 seats selected');
    expect(text()).toContain('up to 6 seats');
  });

  it('drops seats someone else took when the seats are refreshed', async () => {
    const { fake, text, seat, click, refreshButton } = await open('/trips/7');
    click(seat('1A'));
    click(seat('1B'));

    fake.response = of(seatsOf([['1A', 'AVAILABLE'], ['1B', 'BOOKED']]));
    click(refreshButton());

    expect(fake.calls).toEqual([7, 7]);
    expect(text()).toContain('1 of 6 seats selected');
    expect(text()).toContain('1B was just taken');
    expect(seat('1B')?.disabled).toBe(true);
  });

  it("shows the API's error message", async () => {
    const failure = throwError(
      () => new HttpErrorResponse({ status: 404, error: { message: 'Trip not found' } }),
    );
    const { text } = await open('/trips/99', failure);
    expect(text()).toContain('Trip not found');
  });

  it('refuses an address that is not a trip number, without calling the API', async () => {
    const { fake, text } = await open('/trips/abc');
    expect(fake.calls).toHaveLength(0);
    expect(text()).toContain('Trip not found');
  });

    it('links to checkout with the chosen seats', async () => {
    const { root, seat, click } = await open('/trips/7');
    expect(root().querySelector('a[href*="checkout"]')).toBeNull();

    click(seat('1A'));
    click(seat('1B'));

    const href = root().querySelector('a[href*="checkout"]')?.getAttribute('href') ?? '';
    expect(decodeURIComponent(href)).toContain('/trips/7/checkout?seats=1A,1B');
  });
});