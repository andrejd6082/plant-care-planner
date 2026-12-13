import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { PlantService } from '../plants/plant.service';
import { Plant } from '../plants/plant';
import { byUrgency, daysOverdue } from '../plants/overdue';
import { HouseholdService } from '../household/household.service';
import { WhoPicker } from '../household/who-picker';
import { Loading, LoadError } from '../shared/load-states';

// What happened to the last "Watered" tap for one plant.
type SaveState =
  | { kind: 'saving' }
  | { kind: 'done'; by: string }
  | { kind: 'error'; message: string };

@Component({
  selector: 'app-today',
  imports: [WhoPicker, Loading, LoadError],
  templateUrl: './today.html',
  styleUrl: './today.scss',
})
export class Today {
  private readonly plantService = inject(PlantService);
  protected readonly household = inject(HouseholdService);

  // The API's "needs watering" report already leaves out plants that are fine.
  protected readonly plants = this.plantService.needsWatering();
  protected readonly summary = this.plantService.summary();
  private readonly now = new Date();

  // Most urgent first: never watered, then the most days overdue.
  protected readonly thirsty = computed(() => {
    const list = this.plants.hasValue() ? this.plants.value().content : [];
    return [...list].sort(byUrgency(this.now));
  });

  // Keyed by plant id. A plant stays on screen after it is watered, with a
  // confirmation, instead of disappearing under the user's finger.
  protected readonly saves = signal<Record<number, SaveState>>({});

  protected overdueText(plant: Plant): string {
    const days = daysOverdue(plant, this.now);
    if (days === null) return 'Never watered';
    if (days <= 0) return 'Due today';
    return days === 1 ? '1 day overdue' : `${days} days overdue`;
  }

  protected water(plant: Plant): void {
    const who = this.household.current();
    if (!who) return;

    this.setSave(plant.id, { kind: 'saving' });
    this.plantService.water(plant.id, who).subscribe({
      next: () => {
        this.setSave(plant.id, { kind: 'done', by: who });
        this.summary.reload(); // the 7-day count went up
      },
      error: (err: HttpErrorResponse) =>
        this.setSave(plant.id, {
          kind: 'error',
          message:
            err.status === 409
              ? 'Already watered in the last 24 hours.'
              : "Couldn't save. Check your connection and try again.",
        }),
    });
  }

  private setSave(plantId: number, state: SaveState): void {
    this.saves.update((all) => ({ ...all, [plantId]: state }));
  }
}
