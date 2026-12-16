const IST_OFFSET_MIN = 330;
const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function toIst(date: Date): Date {
  return new Date(date.getTime() + IST_OFFSET_MIN * 60000);
}

export function formatIstDate(date: Date): string {
  const ist = toIst(date);
  return `${ist.getUTCDate()} ${MONTHS[ist.getUTCMonth()]} ${ist.getUTCFullYear()}`;
}

export function formatIstDateTime(date: Date): string {
  const ist = toIst(date);
  const hours = ist.getUTCHours();
  const minutes = String(ist.getUTCMinutes()).padStart(2, '0');
  const suffix = hours >= 12 ? 'PM' : 'AM';
  return `${formatIstDate(date)}, ${hours % 12 || 12}:${minutes} ${suffix}`;
}

export function formatRupees(amount: number): string {
  const [whole, paise] = amount.toFixed(2).split('.');
  const last3 = whole.slice(-3);
  const rest = whole.slice(0, -3);
  const grouped = rest
    ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${last3}`
    : last3;
  return `₹${grouped}.${paise}`;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}