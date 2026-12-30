import { BadRequestException } from '@nestjs/common';
import { getSearchWindow } from './search-window';

const now = new Date('2026-12-16T05:00:00Z');

describe('getSearchWindow', () => {
  it('covers the whole India day for a future date', () => {
    const { from, to } = getSearchWindow('2026-12-18', now);
    expect(from.toISOString()).toBe('2026-12-17T18:30:00.000Z');
    expect(to.toISOString()).toBe('2026-12-18T18:30:00.000Z');
  });

  it('starts at the current time for today, so departed trips are skipped', () => {
    const { from, to } = getSearchWindow('2026-12-16', now);
    expect(from).toEqual(now);
    expect(to.toISOString()).toBe('2026-12-16T18:30:00.000Z');
  });

  it('rejects a past date', () => {
    expect(() => getSearchWindow('2026-12-15', now)).toThrow('past date');
  });

  it('uses the India date, not the UTC date', () => {
    const lateUtc = new Date('2026-12-16T20:00:00Z');
    expect(() => getSearchWindow('2026-12-16', lateUtc)).toThrow(BadRequestException);
    expect(getSearchWindow('2026-12-17', lateUtc).from).toEqual(lateUtc);
  });

  it('allows 29 days ahead and rejects 30', () => {
    expect(() => getSearchWindow('2027-01-14', now)).not.toThrow();
    expect(() => getSearchWindow('2027-01-15', now)).toThrow('29 days');
  });

  it('rejects text that is not a real date', () => {
    for (const bad of ['tomorrow', '2026-02-30', '16-12-2026', '2026-13-01']) {
      expect(() => getSearchWindow(bad, now)).toThrow(BadRequestException);
    }
  });
});