export const HOLD_MINUTES = 10;

export function getHoldExpiry(
  now: Date = new Date(),
  minutes: number = HOLD_MINUTES,
): Date {
  return new Date(now.getTime() + minutes * 60000);
}

export function isHoldExpired(
  holdExpiresAt: Date | null,
  now: Date = new Date(),
): boolean {
  if (!holdExpiresAt) return true;
  return holdExpiresAt.getTime() <= now.getTime();
}

export function secondsLeft(
  holdExpiresAt: Date,
  now: Date = new Date(),
): number {
  return Math.max(
    0,
    Math.ceil((holdExpiresAt.getTime() - now.getTime()) / 1000),
  );
}