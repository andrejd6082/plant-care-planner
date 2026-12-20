import { Watering } from '../plants/plant';
import { PEOPLE, wateringsPerWeek } from './weeks';

// Sunday 20 December 2026, local time. Its week starts on Monday the 14th.
const now = new Date(2026, 11, 20, 18, 0);

function watering(when: Date, wateredBy: string | null): Watering {
  // Like the API: UTC without a zone.
  return { id: 1, wateredAt: when.toISOString().replace('Z', ''), wateredBy, notes: null };
}

describe('wateringsPerWeek', () => {
  it('starts weeks on Monday, in local time', () => {
    const weeks = wateringsPerWeek(
      [
        watering(new Date(2026, 11, 13, 23, 59), 'Mom'), // Sunday, last week
        watering(new Date(2026, 11, 14, 0, 1), 'Mom'), // Monday, this week
        watering(new Date(2026, 11, 20, 12, 0), 'Dad'), // Sunday, this week
      ],
      now,
      2,
    );
    expect(weeks.map((w) => w.start.getDate())).toEqual([7, 14]);
    expect(weeks.map((w) => w.total)).toEqual([1, 2]);
    expect(weeks[1].counts[PEOPLE.indexOf('Dad')]).toBe(1);
  });

  it('keeps empty weeks and leaves out older waterings', () => {
    const weeks = wateringsPerWeek([watering(new Date(2026, 8, 1), 'Mom')], now, 8);
    expect(weeks).toHaveLength(8);
    expect(weeks.every((w) => w.total === 0)).toBe(true);
  });

  it('starts every week at midnight, also when the clock changes in between', () => {
    const weeks = wateringsPerWeek([], new Date(2026, 10, 10), 6); // summer time ends 25 October
    expect(weeks.every((w) => w.start.getHours() === 0 && w.start.getDay() === 1)).toBe(true);
  });

  it('counts unknown or missing names as other', () => {
    const weeks = wateringsPerWeek([watering(now, null), watering(now, 'Neighbour')], now, 1);
    expect(weeks[0].counts).toEqual([0, 0, 0, 2]);
  });
});
