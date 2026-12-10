import { Plant } from './plant';
import { parseApiTime } from '../core/api-time';

const DAY_MS = 24 * 60 * 60 * 1000;

// How many whole days past its watering date a plant is, using the same rule
// as the API's needsWatering: due = last watered + recommended days.
// 0 means due today, a negative number means not due yet,
// null means it was never watered (always counts as most urgent).
export function daysOverdue(plant: Plant, now: Date): number | null {
  const due = nextWatering(plant);
  return due === null ? null : Math.floor((now.getTime() - due.getTime()) / DAY_MS);
}

// When the plant should next be watered, or null if it was never watered.
export function nextWatering(plant: Plant): Date | null {
  if (!plant.lastWateredAt) {
    return null;
  }
  return new Date(parseApiTime(plant.lastWateredAt).getTime() + plant.recommendedDaysBetweenWater * DAY_MS);
}

// Most urgent first: never watered, then the most overdue.
export function byUrgency(now: Date) {
  return (a: Plant, b: Plant) => urgency(b, now) - urgency(a, now);
}

function urgency(plant: Plant, now: Date): number {
  return daysOverdue(plant, now) ?? Number.POSITIVE_INFINITY;
}
