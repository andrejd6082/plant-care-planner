import { Component, computed, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PlantService } from '../plant.service';
import { parseApiTime } from '../../core/api-time';
import { Loading, LoadError } from '../../shared/load-states';

@Component({
  selector: 'app-plant-list',
  imports: [DatePipe, RouterLink, Loading, LoadError],
  templateUrl: './plant-list.html',
  styleUrl: './plant-list.scss',
})
export class PlantList {
  protected readonly plants = inject(PlantService).plants();

  // Plants that need water come first, then alphabetical by name.
  protected readonly sorted = computed(() => {
    const list = this.plants.hasValue() ? this.plants.value().content : [];
    return [...list].sort(
      (a, b) => Number(b.needsWatering) - Number(a.needsWatering) || a.name.localeCompare(b.name),
    );
  });

  protected readonly parseApiTime = parseApiTime;
}
