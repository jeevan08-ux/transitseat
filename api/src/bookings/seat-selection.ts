import { BadRequestException } from '@nestjs/common';

export const MAX_SEATS_PER_BOOKING = 6;

export const SEAT_LABEL_PATTERN = /^[LU]?\d{1,2}[A-D]$/i;

export function isValidSeatLabel(label: string): boolean {
  return SEAT_LABEL_PATTERN.test(label.trim());
}

export function normalizeSeatLabels(labels: string[]): string[] {
  if (!Array.isArray(labels) || labels.length === 0) {
    throw new BadRequestException('Select at least one seat');
  }
  if (labels.length > MAX_SEATS_PER_BOOKING) {
    throw new BadRequestException(
      `You can book at most ${MAX_SEATS_PER_BOOKING} seats at a time`,
    );
  }

  const cleaned = labels.map((label) => label.trim().toUpperCase());
  const invalid = cleaned.find((label) => !isValidSeatLabel(label));
  if (invalid !== undefined) {
    throw new BadRequestException(`Invalid seat label: ${invalid}`);
  }
  if (new Set(cleaned).size !== cleaned.length) {
    throw new BadRequestException('The same seat was selected more than once');
  }
  return cleaned;
}