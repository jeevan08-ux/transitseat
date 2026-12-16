import { BookingEmailData, buildConfirmationEmail } from './confirmation-email';

const data: BookingEmailData = {
  reference: 'TSK7M2Q9XB',
  contactEmail: 'asha@example.com',
  originCity: 'Coimbatore',
  destinationCity: 'Chennai',
  departureAt: new Date('2026-12-16T16:30:00Z'),
  arrivalAt: new Date('2026-12-17T02:30:00Z'),
  boardingStop: 'Gandhipuram',
  droppingStop: 'Koyambedu',
  busName: 'Kovai Express',
  passengers: [
    { name: 'Asha', seatLabel: '1A' },
    { name: 'Ravi', seatLabel: '1B' },
  ],
  totalAmount: 1500,
};

describe('buildConfirmationEmail', () => {
  it('addresses the email to the contact address', () => {
    expect(buildConfirmationEmail(data).to).toBe('asha@example.com');
  });

  it('puts the route, date and reference in the subject', () => {
    expect(buildConfirmationEmail(data).subject).toBe(
      'Booking confirmed: Coimbatore to Chennai on 16 Dec 2026 (TSK7M2Q9XB)',
    );
  });

  it('shows departure and arrival in India time', () => {
    const { text } = buildConfirmationEmail(data);
    expect(text).toContain('Departure: 16 Dec 2026, 10:00 PM');
    expect(text).toContain('Arrival: 17 Dec 2026, 8:00 AM');
  });

  it('lists every passenger with their seat', () => {
    const { text } = buildConfirmationEmail(data);
    expect(text).toContain('- Asha (seat 1A)');
    expect(text).toContain('- Ravi (seat 1B)');
  });

  it('shows the total in rupees', () => {
    expect(buildConfirmationEmail(data).text).toContain('Total paid: ₹1,500.00');
  });

  it('escapes passenger names in the HTML', () => {
    const email = buildConfirmationEmail({
      ...data,
      passengers: [{ name: '<script>alert(1)</script>', seatLabel: '1A' }],
    });
    expect(email.html).not.toContain('<script>');
    expect(email.html).toContain('&lt;script&gt;');
  });
});