import { Component, computed, input, output, signal } from '@angular/core';
import { SeatCell, SeatMap, SeatMapDeck  } from './seat.models';

const STATUS_TEXT = {
  AVAILABLE: 'available',
  HELD: 'held by someone else',
  BOOKED: 'booked',
} as const;

@Component({
  selector: 'app-seat-grid',
  template: `
    @if (map().decks.length > 1) {
      <div class="mb-3 flex gap-2" role="tablist">
        @for (d of map().decks; track d.deck) {
          <button type="button" role="tab"
            [attr.aria-selected]="d.deck === deck()?.deck"
            (click)="chosenDeck.set(d.deck)"
            class="rounded border px-3 py-1 text-sm"
            [class.bg-slate-900]="d.deck === deck()?.deck"
            [class.text-white]="d.deck === deck()?.deck"
            [class.border-slate-300]="d.deck !== deck()?.deck">
            {{ d.deck === 'LOWER' ? 'Lower deck' : 'Upper deck' }}
          </button>
        }
      </div>
    }

    @if (deck(); as current) {
      <div class="inline-block space-y-2 rounded border border-slate-200 p-4">
        @for (row of current.rows; track row.rowNo) {
          <div class="flex gap-2">
            @for (seat of row.seats; track seat.label) {
              <button type="button"
                [attr.aria-label]="'Seat ' + seat.label + ', ' + statusText(seat)"
                [attr.aria-pressed]="chosen().has(seat.label)"
                [disabled]="seat.status !== 'AVAILABLE' && !chosen().has(seat.label)"
                (click)="seatClicked.emit(seat)"
                [class]="seatClass(seat)">
                {{ seat.label }}
              </button>
            }
          </div>
        }
      </div>
      <ul class="mt-3 flex flex-wrap gap-4 text-xs text-slate-600">
        <li><span class="mr-1 inline-block h-3 w-3 rounded border border-slate-300 bg-white align-middle"></span>Available</li>
        <li><span class="mr-1 inline-block h-3 w-3 rounded bg-slate-900 align-middle"></span>Selected</li>
        <li><span class="mr-1 inline-block h-3 w-3 rounded bg-amber-100 align-middle"></span>Held</li>
        <li><span class="mr-1 inline-block h-3 w-3 rounded bg-slate-200 align-middle"></span>Booked</li>
      </ul>
    }
  `,
})
export class SeatGrid {
  map = input.required<SeatMap>();
  selected = input<string[]>([]);
  seatClicked = output<SeatCell>();

  protected chosenDeck = signal<'LOWER' | 'UPPER'>('LOWER');
  protected chosen = computed(() => new Set(this.selected()));
  protected deck = computed<SeatMapDeck | null>(() => {
    const decks = this.map().decks;
    return decks.find((d) => d.deck === this.chosenDeck()) ?? decks[0] ?? null;
  });

  protected statusText(seat: SeatCell): string {
    return this.chosen().has(seat.label) ? 'selected' : STATUS_TEXT[seat.status];
  }

  protected seatClass(seat: SeatCell): string {
    const base = 'h-10 w-12 rounded border text-xs font-medium';
    const gap = seat.aisleBefore ? ' ml-6' : '';
    if (this.chosen().has(seat.label)) {
      return `${base}${gap} border-slate-900 bg-slate-900 text-white`;
    }
    switch (seat.status) {
      case 'AVAILABLE':
        return `${base}${gap} border-slate-300 bg-white text-slate-900 hover:border-slate-900`;
      case 'HELD':
        return `${base}${gap} cursor-not-allowed border-amber-200 bg-amber-100 text-amber-700`;
      default:
        return `${base}${gap} cursor-not-allowed border-slate-200 bg-slate-200 text-slate-400`;
    }
  }
}