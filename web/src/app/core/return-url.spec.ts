import { safeReturnUrl } from './return-url';

describe('safeReturnUrl', () => {
  it('keeps a path inside the app', () => {
    expect(safeReturnUrl('/trips?date=2026-12-20')).toBe('/trips?date=2026-12-20');
  });

  it('falls back to home for anything that could leave the app', () => {
    for (const bad of ['https://evil.example', '//evil.example', '/\\evil.example', '', null]) {
      expect(safeReturnUrl(bad)).toBe('/');
    }
  });
});