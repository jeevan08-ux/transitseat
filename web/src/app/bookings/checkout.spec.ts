import { INDIAN_MOBILE,buildBookingBody,formatCountdown,parseSeatsParam,secondsLeft,} from './checkout';

describe('parseSeatsParam', () => {
  it('reads the seats and tidies case and spaces', () => {
    expect(parseSeatsParam(' 1a, 1B ,l2c')).toEqual(['1A', '1B', 'L2C']);
  });

  it('returns nothing when the seats are missing', () => {
    expect(parseSeatsParam(null)).toBeNull();
    expect(parseSeatsParam('')).toBeNull();
  });

  it('rejects more than 6 seats', () => {
    expect(parseSeatsParam('1A,1B,1C,1D,2A,2B,2C')).toBeNull();
  });

  it('rejects a label that is not a seat', () => {
    expect(parseSeatsParam('1A,9Z')).toBeNull();
    expect(parseSeatsParam('<script>')).toBeNull();
  });

  it('rejects the same seat twice, ignoring case', () => {
    expect(parseSeatsParam('1A,1a')).toBeNull();
  });

  it('rejects an empty entry between commas', () => {
    expect(parseSeatsParam('1A,,1B')).toBeNull();
  });
});

describe('secondsLeft', () => {
  const expires = '2026-12-16T05:10:00.000Z';
  const now = Date.parse('2026-12-16T05:00:00.000Z');

  it('counts down to the expiry', () => {
    expect(secondsLeft(expires, now)).toBe(600);
    expect(secondsLeft(expires, now + 90_000)).toBe(510);
  });

  it('rounds a part second up, so the clock never shows 00:00 early', () => {
    expect(secondsLeft(expires, now + 599_400)).toBe(1);
  });

  it('is zero at and after the expiry', () => {
    expect(secondsLeft(expires, now + 600_000)).toBe(0);
    expect(secondsLeft(expires, now + 700_000)).toBe(0);
  });

  it('is zero when there is no usable expiry', () => {
    expect(secondsLeft(null, now)).toBe(0);
    expect(secondsLeft('not a date', now)).toBe(0);
  });
});

describe('formatCountdown', () => {
  it('shows minutes and seconds', () => {
    expect(formatCountdown(600)).toBe('10:00');
    expect(formatCountdown(65)).toBe('01:05');
    expect(formatCountdown(9)).toBe('00:09');
  });

  it('never shows a negative time', () => {
    expect(formatCountdown(-5)).toBe('00:00');
  });
});

describe('buildBookingBody', () => {
  const form = {
    boardingStopId: '2',
    droppingStopId: '3',
    contactEmail: ' asha@example.com ',
    contactPhone: ' 9876543210 ',
    passengers: [
      { name: ' Asha ', age: '28', gender: 'FEMALE' as const },
      { name: 'Ravi', age: 31, gender: 'MALE' as const },
    ],
  };

  it('gives each passenger the seat in the same position', () => {
    const body = buildBookingBody(7, ['1A', '1B'], form);
    expect(body.passengers.map((p) => `${p.name}:${p.seatLabel}`)).toEqual([
      'Asha:1A',
      'Ravi:1B',
    ]);
  });

  it('trims text and turns form text into numbers', () => {
    expect(buildBookingBody(7, ['1A', '1B'], form)).toMatchObject({
      tripId: 7,
      boardingStopId: 2,
      droppingStopId: 3,
      contactEmail: 'asha@example.com',
      contactPhone: '9876543210',
      passengers: [{ age: 28 }, { age: 31 }],
    });
  });
});

describe('INDIAN_MOBILE', () => {
  it('accepts a 10 digit number starting with 6 to 9 and rejects the rest', () => {
    expect(INDIAN_MOBILE.test('9876543210')).toBe(true);
    for (const bad of ['1234567890', '98765', '98765432101', '98765abcde']) {
      expect(INDIAN_MOBILE.test(bad)).toBe(false);
    }
  });
});