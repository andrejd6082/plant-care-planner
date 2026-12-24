import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList, CdkDropListGroup } from '@angular/cdk/drag-drop';
import { Component, Injector, afterNextRender, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { PlantService } from '../plants/plant.service';
import { Plant } from '../plants/plant';
import { PlantIcon } from '../plants/plant-icon';
import { Loading, LoadError } from '../shared/load-states';

// All plants in columns, one per room. A plant is moved by dragging it, or
// with the "Move to" list on its card, which also works with the keyboard.
@Component({
  selector: 'app-board',
  imports: [CdkDropListGroup, CdkDropList, CdkDrag, CdkDragHandle, PlantIcon, RouterLink, Loading, LoadError],
  templateUrl: './board.html',
  styleUrl: './board.scss',
})
export class Board {
  private readonly plantService = inject(PlantService);
  private readonly injector = inject(Injector);

  protected readonly plants = this.plantService.plants();

  // Rooms changed on this screen, by plant id, on top of what the API sent.
  // A plant moves on screen at once; if the API refuses, its change is undone.
  private readonly moved = signal<Record<number, string>>({});
  // Plants whose move is being saved. They can't be moved again until it is done.
  protected readonly saving = signal<readonly number[]>([]);
  // What just happened, also read out by screen readers.
  protected readonly message = signal('');
  protected readonly failed = signal(false);

  private readonly list = computed(() => (this.plants.hasValue() ? this.plants.value().content : []));

  // Includes rooms that became empty on this screen, so a plant can go back.
  protected readonly rooms = computed(() =>
    [...new Set(this.list().map((p) => p.room))].sort((a, b) => a.localeCompare(b)),
  );

  protected readonly columns = computed(() =>
    this.rooms().map((room) => ({
      room,
      plants: this.list()
        .filter((p) => this.roomOf(p) === room)
        .sort((a, b) => a.name.localeCompare(b.name)),
    })),
  );

  protected drop(event: CdkDragDrop<string, string, Plant>): void {
    this.move(event.item.data, event.container.data);
  }

  // The card is drawn again in its new column, which would lose the keyboard
  // focus, so it is put back on the same card.
  protected moveWithKeyboard(plant: Plant, room: string): void {
    this.move(plant, room);
    afterNextRender(() => document.getElementById(`move-${plant.id}`)?.focus(), { injector: this.injector });
  }

  private move(plant: Plant, room: string): void {
    const from = this.roomOf(plant);
    if (room === from || this.saving().includes(plant.id)) return;

    this.setRoom(plant, room);
    this.saving.update((ids) => [...ids, plant.id]);
    this.failed.set(false);
    this.message.set(`Moved ${plant.name} to ${room}.`);

    this.plantService.moveRoom(plant.id, room).subscribe({
      next: () => this.doneSaving(plant),
      error: (error: HttpErrorResponse) => {
        this.doneSaving(plant);
        this.setRoom(plant, from);
        this.failed.set(true);
        this.message.set(
          error.status === 404
            ? `${plant.name} was removed, so it can't be moved.`
            : `Couldn't save the move, so ${plant.name} is back in ${from}. Check your connection and try again.`,
        );
      },
    });
  }

  private roomOf(plant: Plant): string {
    return this.moved()[plant.id] ?? plant.room;
  }

  private setRoom(plant: Plant, room: string): void {
    this.moved.update((moved) => ({ ...moved, [plant.id]: room }));
  }

  private doneSaving(plant: Plant): void {
    this.saving.update((ids) => ids.filter((id) => id !== plant.id));
  }
}
