import { BadRequestException } from '@nestjs/common';
import { generateSeatLayout } from '../buses/seat-layout';
import { isValidSeatLabel, normalizeSeatLabels } from './seat-selection';

describe('normalizeSeatLabels', () => {
  it('trims and upper-cases labels', () => {
    expect(normalizeSeatLabels([' 1a', 'l2c'])).toEqual(['1A', 'L2C']);
  });

  it('rejects an empty selection', () => {
    expect(() => normalizeSeatLabels([])).toThrow(BadRequestException);
  });

  it('rejects more than 6 seats', () => {
    const seven = ['1A', '1B', '1C', '1D', '2A', '2B', '2C'];
    expect(() => normalizeSeatLabels(seven)).toThrow('at most 6');
  });

  it('rejects the same seat twice, ignoring case', () => {
    expect(() => normalizeSeatLabels(['1A', '1a'])).toThrow('more than once');
  });

  it('rejects a malformed label', () => {
    expect(() => normalizeSeatLabels(['9Z'])).toThrow('Invalid seat label');
  });
});

describe('isValidSeatLabel', () => {
  it('accepts every label the layout generator can produce', () => {
    for (const type of ['SEATER', 'SLEEPER'] as const) {
      for (const seat of generateSeatLayout(type, 20)) {
        expect(isValidSeatLabel(seat.label)).toBe(true);
      }
    }
  });
});