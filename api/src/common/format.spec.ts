import {
  escapeHtml,
  formatIstDate,
  formatIstDateTime,
  formatRupees,
} from './format';

describe('formatIstDateTime', () => {
  it('shows India time for a UTC date', () => {
    expect(formatIstDateTime(new Date('2026-12-16T16:30:00Z'))).toBe(
      '16 Dec 2026, 10:00 PM',
    );
  });

  it('rolls over to the next day and year in India time', () => {
    expect(formatIstDateTime(new Date('2026-12-31T20:00:00Z'))).toBe(
      '1 Jan 2027, 1:30 AM',
    );
  });

  it('shows midday as 12 PM and midnight as 12 AM', () => {
    expect(formatIstDateTime(new Date('2026-12-16T06:30:00Z'))).toBe(
      '16 Dec 2026, 12:00 PM',
    );
    expect(formatIstDateTime(new Date('2026-12-16T18:30:00Z'))).toBe(
      '17 Dec 2026, 12:00 AM',
    );
  });
});

describe('formatIstDate', () => {
  it('shows only the India date', () => {
    expect(formatIstDate(new Date('2026-12-16T16:30:00Z'))).toBe('16 Dec 2026');
  });
});

describe('formatRupees', () => {
  it('formats thousands', () => {
    expect(formatRupees(2250)).toBe('₹2,250.00');
  });

  it('uses Indian grouping for lakhs', () => {
    expect(formatRupees(125000)).toBe('₹1,25,000.00');
  });

  it('keeps paise', () => {
    expect(formatRupees(750.5)).toBe('₹750.50');
  });
});

describe('escapeHtml', () => {
  it('escapes characters that could break out of HTML', () => {
    expect(escapeHtml(`<b>"A" & 'B'</b>`)).toBe(
      '&lt;b&gt;&quot;A&quot; &amp; &#39;B&#39;&lt;/b&gt;',
    );
  });
});