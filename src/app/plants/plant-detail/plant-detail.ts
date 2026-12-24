import { Component, computed, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { PlantService } from '../plant.service';
import { PlantIcon } from '../plant-icon';
import { daysOverdue, nextWatering } from '../overdue';
import { parseApiTime } from '../../core/api-time';
import { Loading, LoadError } from '../../shared/load-states';
import { FertiliseForm } from './fertilise-form';
import { MoveRoomForm } from './move-room-form';
import { WaterForm } from './water-form';

@Component({
  selector: 'app-plant-detail',
  imports: [DatePipe, PlantIcon, RouterLink, Loading, LoadError, FertiliseForm, MoveRoomForm, WaterForm],
  templateUrl: './plant-detail.html',
  styleUrl: './plant-detail.scss',
})
export class PlantDetail {
  // Filled from the :id in the URL (withComponentInputBinding in app.config).
  readonly id = input.required<string>();
  private readonly plantId = computed(() => Number(this.id()));

  private readonly plantService = inject(PlantService);
  private readonly router = inject(Router);
  protected readonly plant = this.plantService.plant(this.plantId);
  protected readonly history = this.plantService.waterings(this.plantId);
  protected readonly fertilisings = this.plantService.fertilisations(this.plantId);

  // A 404 is not a broken connection: the plant does not exist (or was deleted).
  protected readonly notFound = computed(
    () => (this.plant.error() as HttpErrorResponse | undefined)?.status === 404,
  );

  protected readonly status = computed(() => {
    if (!this.plant.hasValue()) return '';
    const plant = this.plant.value();
    const days = daysOverdue(plant, new Date());
    if (days === null) return 'Never watered';
    if (days > 0) return days === 1 ? 'Needs water, 1 day overdue' : `Needs water, ${days} days overdue`;
    if (days === 0) return 'Needs water today';
    return '';
  });

  protected readonly next = computed(() => (this.plant.hasValue() ? nextWatering(this.plant.value()) : null));

  // After a watering is saved: the status, next watering and history change.
  protected watered(): void {
    this.plant.reload();
    this.history.reload();
  }

  // After a fertilising is saved: "Last fertilised" and the history change.
  protected fertilised(): void {
    this.plant.reload();
    this.fertilisings.reload();
  }

  protected readonly deleting = signal(false);
  protected readonly deleteError = signal(false);

  // Asks first, because a deleted plant is gone from the app. (The API only
  // soft-deletes, so the data could still be restored in the database.)
  protected remove(name: string): void {
    if (!confirm(`Delete ${name}? It will disappear from the app.`)) return;
    this.deleting.set(true);
    this.deleteError.set(false);
    this.plantService.remove(this.plantId()).subscribe({
      next: () => this.router.navigate(['/plants']),
      error: () => {
        this.deleting.set(false);
        this.deleteError.set(true);
      },
    });
  }

  protected readonly parseApiTime = parseApiTime;
}
