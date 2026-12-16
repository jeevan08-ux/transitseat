import {
  escapeHtml,
  formatIstDate,
  formatIstDateTime,
  formatRupees,
} from '../common/format';

export interface BookingEmailData {
  reference: string;
  contactEmail: string;
  originCity: string;
  destinationCity: string;
  departureAt: Date;
  arrivalAt: Date;
  boardingStop: string;
  droppingStop: string;
  busName: string;
  passengers: { name: string; seatLabel: string }[];
  totalAmount: number;
}

export interface BuiltEmail {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export function buildConfirmationEmail(d: BookingEmailData): BuiltEmail {
  const route = `${d.originCity} to ${d.destinationCity}`;
  const total = formatRupees(d.totalAmount);

  const subject = `Booking confirmed: ${route} on ${formatIstDate(d.departureAt)} (${d.reference})`;

  const details: [string, string][] = [
    ['Reference', d.reference],
    ['Route', route],
    ['Bus', d.busName],
    ['Departure', formatIstDateTime(d.departureAt)],
    ['Arrival', formatIstDateTime(d.arrivalAt)],
    ['Boarding point', d.boardingStop],
    ['Dropping point', d.droppingStop],
  ];

  const text = [
    'Your booking is confirmed.',
    '',
    ...details.map(([label, value]) => `${label}: ${value}`),
    '',
    'Passengers:',
    ...d.passengers.map((p) => `- ${p.name} (seat ${p.seatLabel})`),
    '',
    `Total paid: ${total}`,
    '',
    'Please carry a valid photo ID while travelling.',
  ].join('\n');

  const detailRows = details
    .map(
      ([label, value]) =>
        `<tr><td style="padding:4px 12px 4px 0;color:#64748b">${escapeHtml(label)}</td>` +
        `<td style="padding:4px 0"><strong>${escapeHtml(value)}</strong></td></tr>`,
    )
    .map((row) => row)
    .join('');

  const passengerItems = d.passengers
    .map((p) => `<li>${escapeHtml(p.name)} (seat ${escapeHtml(p.seatLabel)})</li>`)
    .join('');

  const html = `<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;color:#0f172a">
  <h2 style="margin-bottom:4px">Booking confirmed</h2>
  <p style="margin-top:0;color:#475569">${escapeHtml(route)}</p>
  <table style="border-collapse:collapse">${detailRows}</table>
  <h3>Passengers</h3>
  <ul>${passengerItems}</ul>
  <p><strong>Total paid: ${escapeHtml(total)}</strong></p>
  <p style="color:#64748b;font-size:13px">Please carry a valid photo ID while travelling.</p>
</div>`;

  return { to: d.contactEmail, subject, text, html };
}