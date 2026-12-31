import { TestBed } from '@angular/core/testing';
import { SeatGrid } from './seat-grid';
import { SeatCell, SeatMap, SeatStatus } from './seat.models';

const cell = (
  label: string,
  colNo: number,
  status: SeatStatus = 'AVAILABLE',
  aisleBefore = false,
): SeatCell => ({ label, colNo, status, aisleBefore });

const seater: SeatMap = {
  decks: [
    {
      deck: 'LOWER',
      rows: [
        {
          rowNo: 1,
          seats: [
            cell('1A', 1),
            cell('1B', 2, 'BOOKED'),
            cell('1C', 3, 'HELD', true),
            cell('1D', 4),
          ],
        },
      ],
    },
  ],
  totalSeats: 4,
  availableSeats: 2,
};

const sleeper: SeatMap = {
  decks: [
    { deck: 'LOWER', rows: [{ rowNo: 1, seats: [cell('L1A', 1)] }] },
    { deck: 'UPPER', rows: [{ rowNo: 1, seats: [cell('U1A', 1)] }] },
  ],
  totalSeats: 2,
  availableSeats: 2,
};

function render(map: SeatMap, selected: string[] = []) {
  const fixture = TestBed.createComponent(SeatGrid);
  fixture.componentRef.setInput('map', map);
  fixture.componentRef.setInput('selected', selected);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const seat = (label: string) =>
    root.querySelector<HTMLButtonElement>(`button[aria-label^="Seat ${label},"]`);
  return { fixture, root, seat };
}

describe('SeatGrid', () => {
  it('labels every seat with its status', () => {
    const { seat } = render(seater);
    expect(seat('1A')?.getAttribute('aria-label')).toBe('Seat 1A, available');
    expect(seat('1B')?.getAttribute('aria-label')).toBe('Seat 1B, booked');
    expect(seat('1C')?.getAttribute('aria-label')).toBe('Seat 1C, held by someone else');
  });

  it('disables taken seats but keeps a selected seat clickable', () => {
    const plain = render(seater);
    expect(plain.seat('1A')?.disabled).toBe(false);
    expect(plain.seat('1B')?.disabled).toBe(true);
    expect(plain.seat('1C')?.disabled).toBe(true);

    const withSelection = render(seater, ['1B']);
    expect(withSelection.seat('1B')?.disabled).toBe(false);
    expect(withSelection.seat('1B')?.getAttribute('aria-label')).toBe('Seat 1B, selected');
  });

  it('tells the page which seat was clicked', () => {
    const { fixture, seat } = render(seater);
    const clicked: SeatCell[] = [];
    fixture.componentInstance.seatClicked.subscribe((c) => clicked.push(c));
    seat('1A')?.click();
    expect(clicked.map((c) => c.label)).toEqual(['1A']);
  });

  it('shows no deck tabs for a single deck', () => {
    expect(render(seater).root.querySelector('[role="tab"]')).toBeNull();
  });

  it('switches decks on a sleeper bus', () => {
    const { fixture, root, seat } = render(sleeper);
    expect(seat('L1A')).not.toBeNull();
    expect(seat('U1A')).toBeNull();

    const upper = [...root.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find(
      (tab) => tab.textContent?.includes('Upper'),
    );
    upper?.click();
    fixture.detectChanges();

    expect(seat('U1A')).not.toBeNull();
    expect(seat('L1A')).toBeNull();
  });
});