import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { SearchTripsDto } from './search-trips.dto';

const make = (overrides: Record<string, unknown> = {}) =>
  plainToInstance(SearchTripsDto, {
    from: 'Coimbatore',
    to: 'Chennai',
    date: '2026-12-20',
    ...overrides,
  });

const failedFields = async (dto: SearchTripsDto) =>
  (await validate(dto)).map((e) => e.property);

describe('SearchTripsDto', () => {
  it('accepts the minimum and fills in the defaults', async () => {
    const dto = make();
    expect(await validate(dto)).toHaveLength(0);
    expect(dto.page).toBe(1);
    expect(dto.pageSize).toBe(10);
    expect(dto.sort).toBe('departure');
  });

  it('converts query strings to numbers', async () => {
    const dto = make({ page: '2', pageSize: '25' });
    expect(await validate(dto)).toHaveLength(0);
    expect(dto.page).toBe(2);
    expect(dto.pageSize).toBe(25);
  });

  it('requires from and to', async () => {
    const fields = await failedFields(make({ from: undefined, to: '' }));
    expect(fields).toEqual(expect.arrayContaining(['from', 'to']));
  });

  it('rejects a date that is not YYYY-MM-DD', async () => {
    expect(await failedFields(make({ date: '20-12-2026' }))).toContain('date');
  });

  it('rejects a page size over 50 and a page below 1', async () => {
    expect(await failedFields(make({ pageSize: '100' }))).toContain('pageSize');
    expect(await failedFields(make({ page: '0' }))).toContain('page');
  });

  it('rejects an unknown sort or bus type', async () => {
    expect(await failedFields(make({ sort: 'rating' }))).toContain('sort');
    expect(await failedFields(make({ busType: 'LUXURY' }))).toContain('busType');
  });
});