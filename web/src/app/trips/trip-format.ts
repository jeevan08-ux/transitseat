const IST_OFFSET_MIN = 330;
const DAY_MS = 24 * 60 * 60 * 1000;

export const MAX_DAYS_AHEAD = 29;

function toIst(date: Date): Date {
  return new Date(date.getTime() + IST_OFFSET_MIN * 60000);
}

export function formatTime(iso: string): string {
  const ist = toIst(new Date(iso));
  const hours = ist.getUTCHours();
  const minutes = String(ist.getUTCMinutes()).padStart(2, '0');
  return `${hours % 12 || 12}:${minutes} ${hours >= 12 ? 'PM' : 'AM'}`;
}

export function formatDuration(departureIso: string, arrivalIso: string): string {
  const total = Math.round((Date.parse(arrivalIso) - Date.parse(departureIso)) / 60000);
  if (!(total > 0)) return '';
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (hours === 0) return `${minutes}m`;
  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
}

export function formatRupees(amount: number): string {
  const [whole, paise] = amount.toFixed(2).split('.');
  const last3 = whole.slice(-3);
  const rest = whole.slice(0, -3);
  const grouped = rest
    ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${last3}`
    : last3;
  return paise === '00' ? `₹${grouped}` : `₹${grouped}.${paise}`;
}

export function istToday(now: Date = new Date()): string {
  return toIst(now).toISOString().slice(0, 10);
}

export function istDateOffset(days: number, now: Date = new Date()): string {
  return toIst(new Date(now.getTime() + days * DAY_MS)).toISOString().slice(0, 10);
}

export function seatsLabel(available: number): string {
  if (available <= 0) return 'Sold out';
  return available === 1 ? '1 seat left' : `${available} seats left`;
}