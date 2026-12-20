import { parseApiTime } from '../core/api-time';
import { Watering } from '../plants/plant';
import { MEMBERS } from '../household/household.service';

export const OTHER = 'Other'; // a missing or unknown name
// Always in this order, so a person keeps the same colour in the chart.
export const PEOPLE: readonly string[] = [...MEMBERS, OTHER];

export interface Week {
  start: Date; // Monday 00:00, local time
  counts: number[]; // waterings per person, in the order of PEOPLE
  total: number;
}

// Counts waterings per week and per person for the last `count` weeks, oldest
// first. Weeks without waterings are included with 0, otherwise the chart would
// hide that the plants were forgotten.
export function wateringsPerWeek(waterings: Watering[], now: Date, count: number): Week[] {
  const thisMonday = mondayOf(now);
  const weeks: Week[] = Array.from({ length: count }, (_, i) => {
    const start = new Date(thisMonday);
    // setDate and not "minus 7 * 24 hours": a week in which the clock changes
    // is an hour shorter or longer.
    start.setDate(start.getDate() - 7 * (count - 1 - i));
    return { start, counts: PEOPLE.map(() => 0), total: 0 };
  });

  for (const watering of waterings) {
    const monday = mondayOf(parseApiTime(watering.wateredAt)).getTime();
    const week = weeks.find((w) => w.start.getTime() === monday);
    if (!week) continue; // older than the first week
    const person = PEOPLE.indexOf(watering.wateredBy ?? OTHER);
    week.counts[person === -1 ? PEOPLE.indexOf(OTHER) : person]++;
    week.total++;
  }
  return weeks;
}

function mondayOf(date: Date): Date {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const daysSinceMonday = (monday.getDay() + 6) % 7; // getDay(): Sunday is 0
  monday.setDate(monday.getDate() - daysSinceMonday);
  return monday;
}
