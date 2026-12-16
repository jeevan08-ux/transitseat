import { calculateTotal } from './pricing';

describe('calculateTotal', () => {
  it('multiplies the price by the number of seats', () => {
    expect(calculateTotal(750, 3)).toBe(2250);
  });

  it('keeps the paise exact', () => {
    expect(calculateTotal(499.99, 3)).toBe(1499.97);
  });

  it('avoids floating point drift', () => {
    expect(calculateTotal(0.1, 3)).toBe(0.3); 
  });

  it('rejects fewer than one seat', () => {
    expect(() => calculateTotal(750, 0)).toThrow('seatCount');
    expect(() => calculateTotal(750, 2.5)).toThrow('seatCount');
  });

  it('rejects a price that is not positive', () => {
    expect(() => calculateTotal(0, 2)).toThrow('pricePerSeat');
    expect(() => calculateTotal(-5, 2)).toThrow('pricePerSeat');
  });
});