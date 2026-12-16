export interface RefundTier {
  minHoursBefore: number;
  percent: number;
}

export const REFUND_TIERS: RefundTier[] = [
  { minHoursBefore: 24, percent: 80 },
  { minHoursBefore: 12, percent: 50 },
  { minHoursBefore: 2, percent: 25 },
];

export function getRefundPercent(
  departureAt: Date,
  now: Date = new Date(),
): number {
  const hoursLeft = (departureAt.getTime() - now.getTime()) / 36e5;
  const tier = REFUND_TIERS.find((t) => hoursLeft >= t.minHoursBefore);
  return tier ? tier.percent : 0;
}

export function calculateRefund(
  totalAmount: number,
  departureAt: Date,
  now: Date = new Date(),
): number {
  const percent = getRefundPercent(departureAt, now);
  const paise = Math.round(totalAmount * 100);
  return Math.round((paise * percent) / 100) / 100;
}