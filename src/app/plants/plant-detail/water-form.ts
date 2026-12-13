import { Component, inject, input, output, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { PlantService } from '../plant.service';
import { HouseholdService } from '../../household/household.service';
import { WhoPicker } from '../../household/who-picker';

// Log a watering from the plant page, with an optional note
// ("leaves were yellow"). Today has the quick one-tap version without notes.
@Component({
  selector: 'app-water-form',
  imports: [ReactiveFormsModule, WhoPicker],
  template: `
    <app-who-picker />
    <form [formGroup]="form" (ngSubmit)="save()" novalidate>
      <label for="notes">Note (optional)</label>
      <div class="row">
        <input id="notes" formControlName="notes" autocomplete="off" maxlength="255"
          placeholder="e.g. Leaves looked dry" aria-describedby="water-message" />
        <button type="submit" [disabled]="!household.current() || saving()">
          {{ saving() ? 'Saving…' : 'Watered' }}
        </button>
      </div>
      <p id="water-message" class="message" role="status">
        @if (!household.current()) {
          <span class="hint">Pick who is watering first.</span>
        } @else {
          {{ error() }}
        }
      </p>
    </form>
  `,
  styleUrl: './inline-form.scss',
})
export class WaterForm {
  readonly plantId = input.required<number>();
  readonly saved = output<void>();

  private readonly plantService = inject(PlantService);
  protected readonly household = inject(HouseholdService);
  // 255: the size of the notes column in the database.
  protected readonly form = inject(NonNullableFormBuilder).group({
    notes: ['', Validators.maxLength(255)],
  });
  protected readonly saving = signal(false);
  protected readonly error = signal('');

  protected save(): void {
    const who = this.household.current();
    if (!who || this.form.invalid) return;
    this.saving.set(true);
    this.error.set('');
    this.plantService.water(this.plantId(), who, this.form.controls.notes.value.trim()).subscribe({
      next: () => {
        this.saving.set(false);
        this.form.reset();
        this.saved.emit();
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        this.error.set(
          err.status === 409
            ? 'Already watered in the last 24 hours.'
            : "Couldn't save. Check your connection and try again.",
        );
      },
    });
  }
}
