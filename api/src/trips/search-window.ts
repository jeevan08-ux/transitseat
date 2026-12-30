import { BadRequestException } from '@nestjs/common';
import { istDateString } from './trip-dates';

const IST_OFFSET_MIN = 330;
const DAY_MS = 24 * 60 * 60 * 1000;

export const MAX_DAYS_AHEAD = 29;

function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

export function getSearchWindow(
  date: string,
  now: Date = new Date(),
): { from: Date; to: Date } {
  if (!isRealDate(date)) {
    throw new BadRequestException('date must be a real date like 2026-12-16');
  }

  const daysAhead =
    (Date.parse(`${date}T00:00:00Z`) -
      Date.parse(`${istDateString(now)}T00:00:00Z`)) /
    DAY_MS;
  if (daysAhead < 0) {
    throw new BadRequestException('You cannot search for a past date');
  }
  if (daysAhead > MAX_DAYS_AHEAD) {
    throw new BadRequestException(
      `Trips can only be searched up to ${MAX_DAYS_AHEAD} days ahead`,
    );
  }

  const dayStart = new Date(Date.parse(`${date}T00:00:00Z`) - IST_OFFSET_MIN * 60000);
  return {
    from: daysAhead === 0 ? now : dayStart,
    to: new Date(dayStart.getTime() + DAY_MS),
  };
}