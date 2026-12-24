import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, untracked } from '@angular/core';
import { PlantService } from '../plants/plant.service';
import { Plant } from '../plants/plant';
import { PlantIcon } from '../plants/plant-icon';
import { byUrgency, daysOverdue } from '../plants/overdue';
import { HouseholdService } from '../household/household.service';
import { WhoPicker } from '../household/who-picker';
import { Loading, LoadError } from '../shared/load-states';
import { WateringSync } from '../sync/watering-sync';
import { loadSavedList, saveList } from './saved-list';

@Component({
  selector: 'app-today',
  imports: [DatePipe, PlantIcon, WhoPicker, Loading, LoadError],
  templateUrl: './today.html',
  styleUrl: './today.scss',
})
export class Today {
  private readonly plantService = inject(PlantService);
  protected readonly household = inject(HouseholdService);
  protected readonly sync = inject(WateringSync);

  // The API's "needs watering" report already leaves out plants that are fine.
  protected readonly plants = this.plantService.needsWatering();
  protected readonly summary = this.plantService.summary();
  private readonly now = new Date();

  // The list from the last visit, shown while the API can't give a new one.
  protected readonly saved = loadSavedList();

  // Most urgent first: never watered, then the most days overdue.
  protected readonly thirsty = computed(() => {
    const list = this.plants.hasValue() ? this.plants.value().content : (this.saved?.plants ?? []);
    return [...list].sort(byUrgency(this.now));
  });

  constructor() {
    // Without the plants watered since, so they aren't offered again next time.
    effect(() => {
      if (!this.plants.hasValue()) return;
      const list = this.plants.value().content;
      saveList(list.filter((p) => this.sync.latestFor(p.id)?.status !== 'sent'));
    });

    // A watering reached the API: the 7-day count went up. If the list had
    // failed to load, the server is back, so load it too. Otherwise the list
    // stays, so a plant doesn't disappear under the user's finger.
    effect(() => {
      if (this.sync.sentCount() === 0) return;
      untracked(() => {
        this.summary.reload();
        if (this.plants.error()) this.plants.reload();
      });
    });
  }

  protected overdueText(plant: Plant): string {
    const days = daysOverdue(plant, this.now);
    if (days === null) return 'Never watered';
    if (days <= 0) return 'Due today';
    return days === 1 ? '1 day overdue' : `${days} days overdue`;
  }

  protected water(plant: Plant): void {
    const who = this.household.current();
    if (!who) return;
    void this.sync.log({ plantId: plant.id, plantName: plant.name, wateredBy: who });
  }
}
