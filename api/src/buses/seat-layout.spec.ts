import { generateSeatLayout } from './seat-layout';

describe('generateSeatLayout', () => {
  it('builds 4 seats per row for a seater bus', () => {
    expect(generateSeatLayout('SEATER', 10)).toHaveLength(40);
  });

  it('labels seater seats from 1A to the last row', () => {
    const seats = generateSeatLayout('SEATER', 10);
    expect(seats[0].label).toBe('1A');
    expect(seats[39].label).toBe('10D');
  });

  it('never repeats a label', () => {
    for (const type of ['SEATER', 'SLEEPER'] as const) {
      const labels = generateSeatLayout(type, 8).map((s) => s.label);
      expect(new Set(labels).size).toBe(labels.length);
    }
  });

  it('builds both decks for a sleeper bus', () => {
    const seats = generateSeatLayout('SLEEPER', 6);
    expect(seats).toHaveLength(36);
    expect(seats.filter((s) => s.deck === 'LOWER')).toHaveLength(18);
    expect(seats.filter((s) => s.deck === 'UPPER')).toHaveLength(18);
  });

  it('prefixes sleeper labels with the deck', () => {
    const labels = generateSeatLayout('SLEEPER', 2).map((s) => s.label);
    expect(labels).toContain('L1A');
    expect(labels).toContain('U2C');
  });

  it('uses 4 columns for seaters and 3 for sleepers', () => {
    const seater = generateSeatLayout('SEATER', 3);
    const sleeper = generateSeatLayout('SLEEPER', 3);
    expect(Math.max(...seater.map((s) => s.colNo))).toBe(4);
    expect(Math.max(...sleeper.map((s) => s.colNo))).toBe(3);
  });

  it('keeps labels within the 8 character database limit', () => {
    const seats = generateSeatLayout('SLEEPER', 20);
    expect(seats.every((s) => s.label.length <= 8)).toBe(true);
  });

  it('rejects an invalid number of rows', () => {
    expect(() => generateSeatLayout('SEATER', 0)).toThrow('rows must be');
    expect(() => generateSeatLayout('SEATER', 21)).toThrow('rows must be');
    expect(() => generateSeatLayout('SEATER', 2.5)).toThrow('rows must be');
  });
});