import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { PlantService } from '../plants/plant.service';
import { Loading, LoadError } from '../shared/load-states';
import { WateringsChart } from './waterings-chart';
import { PEOPLE, wateringsPerWeek } from './weeks';

const WEEKS = 8;

// How often the plants were watered, week by week, and by whom.
@Component({
  selector: 'app-stats',
  imports: [DatePipe, Loading, LoadError, WateringsChart],
  templateUrl: './stats.html',
  styleUrl: './stats.scss',
})
export class Stats {
  private readonly plantService = inject(PlantService);

  protected readonly waterings = rxResource({ stream: () => this.plantService.allRecentWaterings() });
  protected readonly weeks = computed(() =>
    wateringsPerWeek(this.waterings.hasValue() ? this.waterings.value() : [], new Date(), WEEKS),
  );
  protected readonly total = computed(() => this.weeks().reduce((sum, week) => sum + week.total, 0));
  protected readonly people = PEOPLE;
}
