import { buildPageMeta, toPage } from './pagination';

describe('toPage', () => {
  it('turns a page number into skip and take', () => {
    expect(toPage(1, 10)).toEqual({ skip: 0, take: 10 });
    expect(toPage(3, 10)).toEqual({ skip: 20, take: 10 });
  });
});

describe('buildPageMeta', () => {
  it('counts a partly filled last page', () => {
    const meta = buildPageMeta(1, 10, 25);
    expect(meta.totalPages).toBe(3);
    expect(meta.total).toBe(25);
  });

  it('sets the next and previous flags', () => {
    expect(buildPageMeta(1, 10, 25)).toMatchObject({ hasNext: true, hasPrevious: false });
    expect(buildPageMeta(2, 10, 25)).toMatchObject({ hasNext: true, hasPrevious: true });
    expect(buildPageMeta(3, 10, 25)).toMatchObject({ hasNext: false, hasPrevious: true });
  });

  it('handles an empty result', () => {
    const meta = buildPageMeta(1, 10, 0);
    expect(meta.totalPages).toBe(0);
    expect(meta.hasNext).toBe(false);
  });
});