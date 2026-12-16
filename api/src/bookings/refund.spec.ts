import { calculateRefund, getRefundPercent } from './refund';

const departure = new Date('2026-12-20T16:30:00Z');
const hoursBefore = (h: number) => new Date(departure.getTime() - h * 36e5);

describe('getRefundPercent', () => {
  it('gives 80% when 24 hours or more remain', () => {
    expect(getRefundPercent(departure, hoursBefore(48))).toBe(80);
  });

  it('includes the exact 24 hour boundary', () => {
    expect(getRefundPercent(departure, hoursBefore(24))).toBe(80);
  });

  it('gives 50% between 12 and 24 hours', () => {
    expect(getRefundPercent(departure, hoursBefore(18))).toBe(50);
  });

  it('gives 25% between 2 and 12 hours', () => {
    expect(getRefundPercent(departure, hoursBefore(5))).toBe(25);
  });

  it('gives nothing inside 2 hours', () => {
    expect(getRefundPercent(departure, hoursBefore(1))).toBe(0);
  });

  it('gives nothing after departure', () => {
    expect(getRefundPercent(departure, hoursBefore(-3))).toBe(0);
  });
});

describe('calculateRefund', () => {
  it('applies the percentage to the total', () => {
    expect(calculateRefund(1000, departure, hoursBefore(30))).toBe(800);
  });

  it('rounds to whole paise', () => {
    expect(calculateRefund(333.33, departure, hoursBefore(18))).toBe(166.67);
  });
});