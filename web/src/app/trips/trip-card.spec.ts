import { TestBed } from '@angular/core/testing';
import { TripCard } from './trip-card';
import { TripSummary } from './trip.models';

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

function render(overrides: Partial<TripSummary> = {}): string {
  const fixture = TestBed.createComponent(TripCard);
  fixture.componentRef.setInput('trip', { ...trip, ...overrides });
  fixture.detectChanges();
  return fixture.nativeElement.textContent;
}

describe('TripCard', () => {
  it('shows the bus name and type', () => {
    const text = render();
    expect(text).toContain('Kovai Express');
    expect(text).toContain('Seater');
    expect(render({ busType: 'SLEEPER' })).toContain('Sleeper');
  });

  it('shows India departure and arrival times with the duration', () => {
    const text = render();
    expect(text).toContain('10:00 PM');
    expect(text).toContain('8:00 AM');
    expect(text).toContain('10h');
  });

  it('shows the price in rupees', () => {
    expect(render()).toContain('₹750');
  });

  it('shows how many seats are left, or sold out', () => {
    expect(render({ availableSeats: 32 })).toContain('32 seats left');
    expect(render({ availableSeats: 1 })).toContain('1 seat left');
    expect(render({ availableSeats: 0 })).toContain('Sold out');
  });
});