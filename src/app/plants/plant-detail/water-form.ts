import { Component, computed, effect, inject, input, output, untracked } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HouseholdService } from '../../household/household.service';
import { WhoPicker } from '../../household/who-picker';
import { WateringSync } from '../../sync/watering-sync';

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
        <button type="submit" [disabled]="!household.current() || waiting()">Watered</button>
      </div>
      <p id="water-message" class="message" role="status">
        @if (!household.current()) {
          <span class="hint">Pick who is watering first.</span>
        } @else if (waiting()) {
          <span class="hint">Saved on this device. It is sent as soon as the server answers.</span>
        } @else if (entry()?.status === 'refused') {
          {{ entry()?.problem }}
        }
      </p>
    </form>
  `,
  styleUrl: './inline-form.scss',
})
export class WaterForm {
  readonly plantId = input.required<number>();
  readonly plantName = input.required<string>();
  readonly saved = output<void>();

  private readonly sync = inject(WateringSync);
  protected readonly household = inject(HouseholdService);
  // 255: the size of the notes column in the database.
  protected readonly form = inject(NonNullableFormBuilder).group({
    notes: ['', Validators.maxLength(255)],
  });

  // What happened to the last watering logged on this device.
  protected readonly entry = computed(() => this.sync.latestFor(this.plantId()));
  protected readonly waiting = computed(() => this.entry()?.status === 'waiting');

  constructor() {
    // Tells the page to reload when a watering changes from waiting to sent.
    let wasWaiting = false;
    effect(() => {
      const status = this.entry()?.status;
      if (wasWaiting && status === 'sent') untracked(() => this.saved.emit());
      wasWaiting = status === 'waiting';
    });
  }

  protected save(): void {
    const who = this.household.current();
    if (!who || this.waiting() || this.form.invalid) return;
    void this.sync.log({
      plantId: this.plantId(),
      plantName: this.plantName(),
      wateredBy: who,
      notes: this.form.controls.notes.value.trim() || undefined,
    });
    this.form.reset();
  }
}
