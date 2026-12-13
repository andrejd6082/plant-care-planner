import { Component, inject, input, output, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { PlantService } from '../plant.service';
import { notBlank } from '../../shared/validators';

// A small form on the plant page to move the plant to another room.
// Tells the page when it moved, so the page can reload the plant.
@Component({
  selector: 'app-move-room-form',
  imports: [ReactiveFormsModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="save()" novalidate>
      <label for="room">New room</label>
      <div class="row">
        <input id="room" formControlName="room" autocomplete="off" placeholder="e.g. Bedroom"
          [attr.aria-invalid]="!!problem()" aria-describedby="room-message" />
        <button type="submit" [disabled]="saving()">{{ saving() ? 'Moving…' : 'Move' }}</button>
      </div>
      <p id="room-message" class="message" role="status">{{ problem() }}</p>
    </form>
  `,
  styleUrl: './inline-form.scss',
})
export class MoveRoomForm {
  readonly plantId = input.required<number>();
  readonly currentRoom = input.required<string>();
  readonly moved = output<void>();

  private readonly plantService = inject(PlantService);
  protected readonly form = inject(NonNullableFormBuilder).group({
    room: ['', [Validators.required, notBlank]],
  });
  protected readonly saving = signal(false);
  // What is wrong, shown under the field: no room typed, the same room,
  // or the save failed.
  protected readonly problem = signal('');

  protected save(): void {
    const room = this.form.controls.room.value.trim();
    if (this.form.invalid) {
      this.problem.set('Enter the room to move it to.');
      return;
    }
    if (room.toLowerCase() === this.currentRoom().toLowerCase()) {
      this.problem.set(`It's already in ${this.currentRoom()}.`);
      return;
    }
    this.saving.set(true);
    this.problem.set('');
    this.plantService.moveRoom(this.plantId(), room).subscribe({
      next: () => {
        this.saving.set(false);
        this.form.reset();
        this.moved.emit();
      },
      error: () => {
        this.saving.set(false);
        this.problem.set("Couldn't move the plant. Check your connection and try again.");
      },
    });
  }
}
