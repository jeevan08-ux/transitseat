import { Component, computed, input } from '@angular/core';
import { formatDuration, formatRupees, formatTime, seatsLabel } from './trip-format';
import { TripSummary } from './trip.models';

@Component({
  selector: 'app-trip-card',
  template: `
    @let v = view();
    <article class="flex flex-wrap items-center justify-between gap-4 rounded border border-slate-200 p-4">
      <div>
        <p class="font-medium text-slate-900">{{ trip().busName }}</p>
        <p class="text-sm text-slate-500">{{ v.busType }}</p>
      </div>
      <div class="text-center">
        <p class="text-lg font-semibold text-slate-900">{{ v.depart }} → {{ v.arrive }}</p>
        <p class="text-sm text-slate-500">{{ v.duration }}</p>
      </div>
      <div class="text-right">
        <p class="text-lg font-semibold text-slate-900">{{ v.price }}</p>
        <p class="text-sm" [class.text-red-600]="v.soldOut" [class.text-slate-500]="!v.soldOut">{{ v.seats }}</p>
      </div>
    </article>
  `,
})
export class TripCard {
  trip = input.required<TripSummary>();

  protected view = computed(() => {
    const t = this.trip();
    return {
      depart: formatTime(t.departureAt),
      arrive: formatTime(t.arrivalAt),
      duration: formatDuration(t.departureAt, t.arrivalAt),
      price: formatRupees(t.price),
      seats: seatsLabel(t.availableSeats),
      soldOut: t.availableSeats <= 0,
      busType: t.busType === 'SLEEPER' ? 'Sleeper' : 'Seater',
    };
  });
}