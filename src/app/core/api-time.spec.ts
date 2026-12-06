import { parseApiTime } from './api-time';

describe('parseApiTime', () => {
  it('reads a time without a zone as UTC', () => {
    expect(parseApiTime('2026-11-27T12:53:57').toISOString()).toBe('2026-11-27T12:53:57.000Z');
  });

  it('keeps fractions of a second', () => {
    expect(parseApiTime('2026-11-22T20:10:09.793009').toISOString()).toBe('2026-11-22T20:10:09.793Z');
  });

  it('leaves a time that already has a zone alone', () => {
    expect(parseApiTime('2026-11-27T12:53:57Z').toISOString()).toBe('2026-11-27T12:53:57.000Z');
    expect(parseApiTime('2026-11-27T13:53:57+01:00').toISOString()).toBe('2026-11-27T12:53:57.000Z');
  });
});
