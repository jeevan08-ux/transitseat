import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateBusDto } from './create-bus.dto';
import { CreateRouteDto } from './create-route.dto';
import { CreateScheduleDto } from './create-schedule.dto';

const failedFields = async (dto: object) =>
  (await validate(dto)).map((e) => e.property);

const bus = (overrides: Record<string, unknown> = {}) =>
  plainToInstance(CreateBusDto, {
    name: 'Kovai Express',
    registrationNo: 'TN38AB1234',
    type: 'SEATER',
    rows: 10,
    ...overrides,
  });

const boarding = { type: 'BOARDING', name: 'Gandhipuram', offsetMinutes: -30 };
const dropping = { type: 'DROPPING', name: 'Koyambedu', offsetMinutes: 0 };
const route = (overrides: Record<string, unknown> = {}) =>
  plainToInstance(CreateRouteDto, {
    originCity: 'Coimbatore',
    destinationCity: 'Chennai',
    distanceKm: 500,
    durationMinutes: 600,
    stops: [boarding, dropping],
    ...overrides,
  });

const schedule = (overrides: Record<string, unknown> = {}) =>
  plainToInstance(CreateScheduleDto, {
    routeId: 1,
    busId: 1,
    departureTime: '22:00',
    daysOfWeek: [1, 5],
    price: 750,
    ...overrides,
  });

describe('CreateBusDto', () => {
  it('accepts a registration typed with spaces, dashes and lower case', async () => {
    expect(await validate(bus({ registrationNo: 'tn 38-ab 1234' }))).toHaveLength(0);
  });

  it('rejects a malformed registration', async () => {
    for (const registrationNo of ['1234', 'TN38', 'TNAB1234']) {
      expect(await failedFields(bus({ registrationNo }))).toContain('registrationNo');
    }
  });

  it('rejects rows outside 1 to 20', async () => {
    for (const rows of [0, 21, 2.5]) {
      expect(await failedFields(bus({ rows }))).toContain('rows');
    }
  });
});

describe('CreateRouteDto', () => {
  it('accepts a valid route', async () => {
    expect(await validate(route())).toHaveLength(0);
  });

  it('rejects fewer than 2 stops', async () => {
    expect(await failedFields(route({ stops: [boarding] }))).toContain('stops');
  });

  it('validates each stop', async () => {
    const errors = await validate(
      route({ stops: [{ ...boarding, offsetMinutes: 500 }, dropping] }),
    );
    expect(errors[0].property).toBe('stops');
    expect(errors[0].children?.length).toBeGreaterThan(0);
  });
});

describe('CreateScheduleDto', () => {
  it('accepts a valid schedule', async () => {
    expect(await validate(schedule())).toHaveLength(0);
  });

  it('rejects a departure time that is not HH:MM', async () => {
    for (const departureTime of ['25:00', '9:30', '22:60']) {
      expect(await failedFields(schedule({ departureTime }))).toContain('departureTime');
    }
  });

  it('rejects empty, repeated and out-of-range days', async () => {
    for (const daysOfWeek of [[], [1, 1], [7], [-1]]) {
      expect(await failedFields(schedule({ daysOfWeek }))).toContain('daysOfWeek');
    }
  });
});