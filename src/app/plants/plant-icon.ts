import { Component, computed, input } from '@angular/core';
import { Plant } from './plant';

// Words to look for in a plant's species or name.
const ICONS: readonly [word: string, icon: string][] = [
  ['cact', '🌵'], // cactus and Cactaceae
  ['orchid', '🌸'],
  ['phalaenopsis', '🌸'],
  ['swamp rose', '🌹'],
  ['rosa palustris', '🌹'],
  ['basil', '🌿'],
  ['fern', '🌿'],
  ['monstera', '🍃'],
  ['pothos', '🍃'],
  ['epipremnum', '🍃'],
];
const DEFAULT_ICON = '🪴';

// The species counts first, because the name can be anything the family likes.
export function iconFor(plant: Pick<Plant, 'name' | 'species'>): string {
  return findIcon(plant.species) ?? findIcon(plant.name) ?? DEFAULT_ICON;
}

function findIcon(text: string): string | undefined {
  return ICONS.find(([word]) => text.toLowerCase().includes(word))?.[1];
}

// The icon next to a plant's name. Hidden from screen readers, because the
// name beside it already says which plant it is.
@Component({
  selector: 'app-plant-icon',
  template: `{{ icon() }}`,
  styles: `:host { display: inline-block; margin-right: 0.25em; }`,
  host: { 'aria-hidden': 'true' },
})
export class PlantIcon {
  readonly plant = input.required<Pick<Plant, 'name' | 'species'>>();
  protected readonly icon = computed(() => iconFor(this.plant()));
}
