import {
  generateBookingReference,
  isValidBookingReference,
} from './booking-reference';

describe('generateBookingReference', () => {
  it('starts with TS and is 10 characters long', () => {
    const ref = generateBookingReference();
    expect(ref.startsWith('TS')).toBe(true);
    expect(ref).toHaveLength(10);
  });

  it('never uses easily confused characters', () => {
    for (let i = 0; i < 1000; i++) {
      expect(generateBookingReference().slice(2)).not.toMatch(/[01IO]/);
    }
  });

  it('does not repeat across 1000 references', () => {
    const refs = new Set<string>();
    for (let i = 0; i < 1000; i++) refs.add(generateBookingReference());
    expect(refs.size).toBe(1000);
  });

  it('produces references the validator accepts', () => {
    expect(isValidBookingReference(generateBookingReference())).toBe(true);
  });
});

describe('isValidBookingReference', () => {
  it('rejects malformed references', () => {
    expect(isValidBookingReference('tsk7m2q9xb')).toBe(false);
    expect(isValidBookingReference('TSK7M2Q9X')).toBe(false);
    expect(isValidBookingReference('TSK7M2Q9XO')).toBe(false);
    expect(isValidBookingReference('XXK7M2Q9XB')).toBe(false);
  });
});