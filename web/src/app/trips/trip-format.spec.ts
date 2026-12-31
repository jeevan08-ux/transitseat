import { formatDuration,formatRupees,formatTime,istDateOffset,istToday, seatsLabel} from './trip-format';

describe('formatTime', () => {
  it('shows India time for a UTC time', () => {
    expect(formatTime('2026-12-16T16:30:00Z')).toBe('10:00 PM');
  });

  it('shows midday as 12 PM and midnight as 12 AM', () => {
    expect(formatTime('2026-12-16T06:30:00Z')).toBe('12:00 PM');
    expect(formatTime('2026-12-16T18:30:00Z')).toBe('12:00 AM');
  });
});

describe('formatDuration', () => {
  it('shows whole hours', () => {
    expect(formatDuration('2026-12-16T16:30:00Z', '2026-12-17T02:30:00Z')).toBe('10h');
  });

  it('shows hours and minutes', () => {
    expect(formatDuration('2026-12-16T16:30:00Z', '2026-12-17T03:00:00Z')).toBe('10h 30m');
  });

  it('shows minutes only for under an hour', () => {
    expect(formatDuration('2026-12-16T16:30:00Z', '2026-12-16T17:15:00Z')).toBe('45m');
  });

  it('returns nothing when arrival is not after departure', () => {
    expect(formatDuration('2026-12-16T16:30:00Z', '2026-12-16T16:30:00Z')).toBe('');
  });
});

describe('formatRupees', () => {
  it('formats whole rupees without paise', () => {
    expect(formatRupees(750)).toBe('₹750');
  });

  it('uses Indian grouping for lakhs', () => {
    expect(formatRupees(125000)).toBe('₹1,25,000');
  });

  it('keeps paise when there are some', () => {
    expect(formatRupees(750.5)).toBe('₹750.50');
  });
});

describe('India dates', () => {
  it('gives the India date for today', () => {
    expect(istToday(new Date('2026-12-16T05:00:00Z'))).toBe('2026-12-16');
  });

  it('uses the India date when UTC is still on the previous day', () => {
    expect(istToday(new Date('2026-12-16T20:00:00Z'))).toBe('2026-12-17');
  });

  it('finds the last day the API will accept', () => {
    expect(istDateOffset(29, new Date('2026-12-16T05:00:00Z'))).toBe('2027-01-14');
  });
});

describe('seatsLabel', () => {
  it('shows how many seats are left', () => {
    expect(seatsLabel(32)).toBe('32 seats left');
  });

  it('uses the singular for one seat', () => {
    expect(seatsLabel(1)).toBe('1 seat left');
  });

  it('shows sold out at zero', () => {
    expect(seatsLabel(0)).toBe('Sold out');
  });
});