import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { BusType, TripSearchQuery, TripSort } from './trip.models';

const BUS_TYPES: BusType[] = ['SEATER', 'SLEEPER'];
const SORTS: TripSort[] = ['departure', 'price'];

export function queryFromParams(
  get: (key: string) => string | null,
): TripSearchQuery | null {
  const from = get('from')?.trim();
  const to = get('to')?.trim();
  const date = get('date')?.trim();
  if (!from || !to || !date) return null;

  const query: TripSearchQuery = { from, to, date };
  const busType = get('busType');
  const sort = get('sort');
  const page = Number(get('page'));
  if (BUS_TYPES.includes(busType as BusType)) query.busType = busType as BusType;
  if (SORTS.includes(sort as TripSort)) query.sort = sort as TripSort;
  if (Number.isInteger(page) && page > 1) query.page = page;
  return query;
}

export function paramsFromQuery(query: TripSearchQuery): Record<string, string> {
  const params: Record<string, string> = {};
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    const text = String(value).trim();
    if (text !== '') params[key] = text;
  }
  return params;
}

export const differentCities: ValidatorFn = (
  group: AbstractControl,
): ValidationErrors | null => {
  const from = String(group.get('from')?.value ?? '').trim().toLowerCase();
  const to = String(group.get('to')?.value ?? '').trim().toLowerCase();
  return from !== '' && from === to ? { sameCity: true } : null;
};