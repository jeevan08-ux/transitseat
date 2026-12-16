export function calculateTotal(pricePerSeat: number, seatCount: number): number {
  if (!Number.isInteger(seatCount) || seatCount < 1) {
    throw new Error('seatCount must be a whole number of at least 1');
  }
  if (!(pricePerSeat > 0)) {
    throw new Error('pricePerSeat must be greater than 0');
  }
  return (Math.round(pricePerSeat * 100) * seatCount) / 100;
}