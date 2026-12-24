import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PlantService } from '../plant.service';
import { Plant } from '../plant';
import { PlantIcon } from '../plant-icon';
import { parseApiTime } from '../../core/api-time';
import { Loading, LoadError } from '../../shared/load-states';

@Component({
  selector: 'app-plant-list',
  imports: [DatePipe, PlantIcon, RouterLink, Loading, LoadError],
  templateUrl: './plant-list.html',
  styleUrl: './plant-list.scss',
})
export class PlantList {
  private readonly plantService = inject(PlantService);

  // The chosen filters; '' means "all".
  protected readonly room = signal('');
  protected readonly species = signal('');
  private readonly filter = computed(() =>
    this.room() || this.species() ? { room: this.room() || undefined, species: this.species() || undefined } : undefined,
  );

  // All plants: shown when no filter is chosen, and the source of the
  // dropdown options (so the options don't shrink while filtering).
  protected readonly all = this.plantService.plants();
  // Plants the API filtered by room/species. Only loads while a filter is set.
  private readonly filtered = this.plantService.plants(this.filter);
  protected readonly plants = computed(() => (this.filter() ? this.filtered : this.all));

  protected readonly rooms = computed(() => this.distinct((p) => p.room));
  protected readonly speciesList = computed(() => this.distinct((p) => p.species));

  // Plants that need water come first, then alphabetical by name.
  protected readonly sorted = computed(() => {
    const plants = this.plants();
    const list = plants.hasValue() ? plants.value().content : [];
    return [...list].sort(
      (a, b) => Number(b.needsWatering) - Number(a.needsWatering) || a.name.localeCompare(b.name),
    );
  });

  protected clearFilters(): void {
    this.room.set('');
    this.species.set('');
  }

  private distinct(field: (plant: Plant) => string): string[] {
    const list = this.all.hasValue() ? this.all.value().content : [];
    return [...new Set(list.map(field))].sort((a, b) => a.localeCompare(b));
  }

  protected readonly parseApiTime = parseApiTime;
}
