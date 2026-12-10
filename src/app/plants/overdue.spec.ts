import { byUrgency, daysOverdue, nextWatering } from './overdue';
import { Plant } from './plant';

function plant(name: string, lastWateredAt: string | null, every = 7): Plant {
  return {
    id: name.length,
    name,
    species: '',
    room: '',
    recommendedDaysBetweenWater: every,
    lastWateredAt,
    lastWateredBy: null,
    lastFertilisedAt: null,
    createdAt: '2026-11-01T00:00:00',
    needsWatering: true,
  };
}

const now = new Date('2026-12-08T12:00:00Z');

describe('daysOverdue', () => {
  it('is null for a plant that was never watered', () => {
    expect(daysOverdue(plant('Fern', null), now)).toBeNull();
  });

  it('is 0 on the day the plant becomes due', () => {
    expect(daysOverdue(plant('Aloe', '2026-12-01T09:00:00'), now)).toBe(0);
  });

  it('counts whole days past the due date', () => {
    expect(daysOverdue(plant('Aloe', '2026-11-28T09:00:00'), now)).toBe(3);
  });

  it('is negative when the plant is not due yet', () => {
    expect(daysOverdue(plant('Aloe', '2026-12-06T12:00:00'), now)).toBe(-5);
  });

  it('reads API times as UTC', () => {
    // Due at 12:00 UTC exactly, which is "now"; due one second later is still -1.
    expect(daysOverdue(plant('Aloe', '2026-12-01T12:00:00'), now)).toBe(0);
    expect(daysOverdue(plant('Aloe', '2026-12-01T12:00:01'), now)).toBe(-1);
  });
});

describe('byUrgency', () => {
  it('puts never-watered plants first, then the most overdue', () => {
    const plants = [
      plant('A', '2026-11-30T12:00:00'), // 1 day overdue
      plant('B', null),
      plant('C', '2026-11-20T12:00:00'), // 11 days overdue
    ];
    expect(plants.sort(byUrgency(now)).map((p) => p.name)).toEqual(['B', 'C', 'A']);
  });
});

describe('nextWatering', () => {
  it('is the last watering plus the recommended days, in UTC', () => {
    expect(nextWatering(plant('Aloe', '2026-12-08T00:10:43'))?.toISOString()).toBe('2026-12-15T00:10:43.000Z');
  });

  it('is null for a plant that was never watered', () => {
    expect(nextWatering(plant('Fern', null))).toBeNull();
  });
});
