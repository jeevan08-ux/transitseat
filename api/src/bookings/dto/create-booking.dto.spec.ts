import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateBookingDto } from './create-booking.dto';

const passenger = { seatLabel: '1A', name: 'Asha', age: 28, gender: 'FEMALE' };

const make = (overrides: Record<string, unknown> = {}) =>
  plainToInstance(CreateBookingDto, {
    tripId: 1,
    boardingStopId: 2,
    droppingStopId: 3,
    passengers: [passenger],
    contactEmail: 'asha@example.com',
    contactPhone: '9876543210',
    ...overrides,
  });

const failedFields = async (dto: CreateBookingDto) =>
  (await validate(dto)).map((e) => e.property);

describe('CreateBookingDto', () => {
  it('accepts a valid booking', async () => {
    expect(await validate(make())).toHaveLength(0);
  });

  it('rejects an empty passenger list', async () => {
    expect(await failedFields(make({ passengers: [] }))).toContain('passengers');
  });

  it('rejects more than 6 passengers', async () => {
    const seven = Array(7).fill(passenger);
    expect(await failedFields(make({ passengers: seven }))).toContain('passengers');
  });

  it('validates each passenger', async () => {
    const errors = await validate(
      make({ passengers: [{ ...passenger, age: 0 }] }),
    );
    expect(errors[0].property).toBe('passengers');
    expect(errors[0].children?.length).toBeGreaterThan(0);
  });

  it('rejects a bad contact phone', async () => {
    expect(await failedFields(make({ contactPhone: '12345' }))).toContain(
      'contactPhone',
    );
  });
});