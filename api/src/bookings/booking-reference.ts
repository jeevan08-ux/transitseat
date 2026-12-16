import { randomInt } from 'crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const REFERENCE_PATTERN = /^TS[A-HJ-NP-Z2-9]{8}$/;

export function generateBookingReference(): string {
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += ALPHABET[randomInt(ALPHABET.length)];
  }
  return `TS${code}`;
}

export function isValidBookingReference(ref: string): boolean {
  return REFERENCE_PATTERN.test(ref);
}