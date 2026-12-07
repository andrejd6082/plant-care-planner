import { Injectable, signal } from '@angular/core';

// The people who water the plants. Fixed buttons instead of a text field:
// quicker to tap and no typos, so "Mom" is always the same name in the API.
export const MEMBERS = ['Andrej', 'Mom', 'Dad'] as const;
export type Member = (typeof MEMBERS)[number];

const STORAGE_KEY = 'plant-care.who';

// Remembers who is using this device, so each of us picks our name once
// and every watering after that is logged under it.
@Injectable({ providedIn: 'root' })
export class HouseholdService {
  readonly current = signal<Member | null>(this.load());

  choose(member: Member): void {
    this.current.set(member);
    try {
      localStorage.setItem(STORAGE_KEY, member);
    } catch {
      // Private browsing can block storage; the choice then lasts until reload.
    }
  }

  private load(): Member | null {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return MEMBERS.find((m) => m === saved) ?? null;
    } catch {
      return null;
    }
  }
}
