import { getHoldExpiry, isHoldExpired, secondsLeft } from './hold';

const now = new Date('2026-12-16T05:00:00Z');
const plus = (seconds: number) => new Date(now.getTime() + seconds * 1000);

describe('getHoldExpiry', () => {
  it('expires 10 minutes after now by default', () => {
    expect(getHoldExpiry(now).toISOString()).toBe('2026-12-16T05:10:00.000Z');
  });

  it('accepts a custom hold length', () => {
    expect(getHoldExpiry(now, 5).toISOString()).toBe('2026-12-16T05:05:00.000Z');
  });
});

describe('isHoldExpired', () => {
  it('is not expired before the expiry time', () => {
    expect(isHoldExpired(plus(1), now)).toBe(false);
  });

  it('is expired exactly at the expiry time', () => {
    expect(isHoldExpired(plus(0), now)).toBe(true);
  });

  it('is expired after the expiry time', () => {
    expect(isHoldExpired(plus(-30), now)).toBe(true);
  });

  it('treats a missing expiry as expired', () => {
    expect(isHoldExpired(null, now)).toBe(true);
  });
});

describe('secondsLeft', () => {
  it('counts down to the expiry', () => {
    expect(secondsLeft(plus(90), now)).toBe(90);
  });

  it('never goes below zero', () => {
    expect(secondsLeft(plus(-45), now)).toBe(0);
  });
});