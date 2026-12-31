import { FormControl, FormGroup } from '@angular/forms';
import { differentCities, paramsFromQuery, queryFromParams } from './trip-query';

const reader = (values: Record<string, string>) => (key: string) => values[key] ?? null;

describe('queryFromParams', () => {
  it('reads every field from the address', () => {
    const query = queryFromParams(
      reader({
        from: ' Coimbatore ', to: 'Chennai', date: '2026-12-20',
        busType: 'SLEEPER', sort: 'price', page: '3',
      }),
    );
    expect(query).toEqual({
      from: 'Coimbatore', to: 'Chennai', date: '2026-12-20',
      busType: 'SLEEPER', sort: 'price', page: 3,
    });
  });

  it('returns nothing unless from, to and date are all present', () => {
    expect(queryFromParams(reader({ from: 'Coimbatore', to: 'Chennai' }))).toBeNull();
    expect(queryFromParams(reader({}))).toBeNull();
  });

  it('ignores a bus type or sort it does not know', () => {
    const query = queryFromParams(
      reader({ from: 'A', to: 'B', date: '2026-12-20', busType: 'LUXURY', sort: 'rating' }),
    );
    expect(query).toEqual({ from: 'A', to: 'B', date: '2026-12-20' });
  });

  it('ignores a page that is not a whole number above 1', () => {
    for (const page of ['1', '0', '-2', '2.5', 'abc']) {
      const query = queryFromParams(reader({ from: 'A', to: 'B', date: '2026-12-20', page }));
      expect(query?.page).toBeUndefined();
    }
  });
});

describe('paramsFromQuery', () => {
  it('keeps only the values that were filled in', () => {
    expect(
      paramsFromQuery({
        from: ' Coimbatore ', to: 'Chennai', date: '2026-12-20',
        busType: undefined, page: 2,
      }),
    ).toEqual({ from: 'Coimbatore', to: 'Chennai', date: '2026-12-20', page: '2' });
  });
});

describe('differentCities', () => {
  const group = (from: string, to: string) =>
    new FormGroup({ from: new FormControl(from), to: new FormControl(to) }, differentCities);

  it('flags the same city however it is typed', () => {
    expect(group('Chennai', ' chennai ').errors).toEqual({ sameCity: true });
  });

  it('allows two different cities', () => {
    expect(group('Coimbatore', 'Chennai').errors).toBeNull();
  });

  it('does not flag two empty fields, since "required" handles those', () => {
    expect(group('', '').errors).toBeNull();
  });
});