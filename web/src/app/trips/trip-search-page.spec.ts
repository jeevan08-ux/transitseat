import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Observable, of, throwError } from 'rxjs';
import { TripSearchPage } from './trip-search-page';
import { TripSearchQuery, TripSearchResult, TripSummary } from './trip.models';
import { TripService } from './trip.service';

const trip: TripSummary = {
  id: 1,
  originCity: 'Coimbatore',
  destinationCity: 'Chennai',
  departureAt: '2026-12-20T16:30:00Z',
  arrivalAt: '2026-12-21T02:30:00Z',
  busName: 'Kovai Express',
  busType: 'SEATER',
  price: 750,
  availableSeats: 32,
};

const firstPage: TripSearchResult = {
  items: [trip],
  meta: { page: 1, pageSize: 10, total: 25, totalPages: 3, hasNext: true, hasPrevious: false },
};

const emptyPage: TripSearchResult = {
  items: [],
  meta: { page: 1, pageSize: 10, total: 0, totalPages: 0, hasNext: false, hasPrevious: false },
};

class FakeTripService {
  calls: TripSearchQuery[] = [];
  response: Observable<TripSearchResult> = of(firstPage);

  search(query: TripSearchQuery) {
    this.calls.push(query);
    return this.response;
  }
}

const searchUrl = '/?from=Coimbatore&to=Chennai&date=2026-12-20&sort=price';

async function open(url: string, response?: Observable<TripSearchResult>) {
  const fake = new FakeTripService();
  if (response) fake.response = response;
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: '', component: TripSearchPage }]),
      { provide: TripService, useValue: fake },
    ],
  });
  const harness = await RouterTestingHarness.create();
  const component = await harness.navigateByUrl(url, TripSearchPage);
  harness.detectChanges();
  const text = () => (harness.routeNativeElement?.textContent ?? '');
  const lastCall = () => fake.calls[fake.calls.length - 1];
  return { fake, component, harness, text, lastCall };
}

describe('TripSearchPage', () => {
  it('asks the user to search and calls nothing when the address has no search', async () => {
    const { fake, text } = await open('/');
    expect(fake.calls).toHaveLength(0);
    expect(text()).toContain('Choose where you are going');
  });

  it('searches from the address and lists the buses', async () => {
    const { fake, text } = await open(searchUrl);
    expect(fake.calls[0]).toEqual({
      from: 'Coimbatore', to: 'Chennai', date: '2026-12-20', sort: 'price',
    });
    expect(text()).toContain('25 buses found');
    expect(text()).toContain('Kovai Express');
    expect(text()).toContain('₹750');
    expect(text()).toContain('10:00 PM');
  });

  it('fills the form from the address', async () => {
    const { component } = await open(searchUrl);
    expect(component.form.getRawValue()).toMatchObject({
      from: 'Coimbatore', to: 'Chennai', date: '2026-12-20', sort: 'price',
    });
  });

  it('says so when no buses are found', async () => {
    const { text } = await open(searchUrl, of(emptyPage));
    expect(text()).toContain('No buses found');
  });

  it("shows the API's error message", async () => {
    const failure = throwError(
      () =>
        new HttpErrorResponse({
          status: 400,
          error: { message: 'You cannot search for a past date' },
        }),
    );
    const { text } = await open(searchUrl, failure);
    expect(text()).toContain('You cannot search for a past date');
  });

  it('puts the form values in the address and searches', async () => {
    const { component, harness, lastCall } = await open('/');
    component.form.patchValue({
      from: ' Coimbatore ', to: 'Chennai', date: '2026-12-20', busType: 'SLEEPER',
    });
    await component.submit();
    harness.detectChanges();
    expect(lastCall()).toEqual({
      from: 'Coimbatore', to: 'Chennai', date: '2026-12-20',
      busType: 'SLEEPER', sort: 'departure',
    });
  });

  it('refuses a search from a city to itself', async () => {
    const { fake, component, harness, text } = await open('/');
    component.form.patchValue({ from: 'Chennai', to: 'chennai' });
    await component.submit();
    harness.detectChanges();
    expect(fake.calls).toHaveLength(0);
    expect(text()).toContain('must be different');
  });

  it('moves between pages and leaves page 1 out of the address', async () => {
    const { component, lastCall } = await open(searchUrl);
    await component.goToPage(2);
    expect(lastCall().page).toBe(2);
    await component.goToPage(1);
    expect(lastCall().page).toBeUndefined();
  });
});