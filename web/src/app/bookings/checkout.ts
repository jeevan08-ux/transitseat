import { MAX_SEATS } from '../seats/seat-selection';
import { CreateBookingBody, Gender } from './booking.models';

export const INDIAN_MOBILE = /^[6-9]\d{9}$/;
const SEAT_LABEL = /^[LU]?\d{1,2}[A-D]$/;

export function parseSeatsParam(value: string | null): string[] | null {
  if (!value) return null;
  const labels = value.split(',').map((s) => s.trim().toUpperCase());
  if (labels.length > MAX_SEATS) return null;
  if (!labels.every((label) => SEAT_LABEL.test(label))) return null;
  return new Set(labels).size === labels.length ? labels : null;
}

export function secondsLeft(expiresAt: string | null, nowMs: number): number {
  if (!expiresAt) return 0;
  const ms = Date.parse(expiresAt) - nowMs;
  return Number.isFinite(ms) ? Math.max(0, Math.ceil(ms / 1000)) : 0;
}

export function formatCountdown(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const minutes = String(Math.floor(total / 60)).padStart(2, '0');
  const rest = String(total % 60).padStart(2, '0');
  return `${minutes}:${rest}`;
}

export interface PassengerFormValue {
  name: string;
  age: number | string;
  gender: Gender;
}

export interface CheckoutFormValue {
  boardingStopId: number | string;
  droppingStopId: number | string;
  contactEmail: string;
  contactPhone: string;
  passengers: PassengerFormValue[];
}

export function buildBookingBody(
  tripId: number,
  seats: string[],
  form: CheckoutFormValue,
): CreateBookingBody {
  return {
    tripId,
    boardingStopId: Number(form.boardingStopId),
    droppingStopId: Number(form.droppingStopId),
    passengers: seats.map((seatLabel, i) => ({
      seatLabel,
      name: form.passengers[i].name.trim(),
      age: Number(form.passengers[i].age),
      gender: form.passengers[i].gender,
    })),
    contactEmail: form.contactEmail.trim(),
    contactPhone: form.contactPhone.trim(),
  };
}