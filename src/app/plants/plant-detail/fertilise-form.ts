import { Component, inject, input, output, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { PlantService } from '../plant.service';
import { notBlank } from '../../shared/validators';

// A small form on the plant page to log a fertilising. Tells the page when
// it saved, so the page can reload "Last fertilised" and the history.
@Component({
  selector: 'app-fertilise-form',
  imports: [ReactiveFormsModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="save()" novalidate>
      <label for="product">Fertiliser used</label>
      <div class="row">
        <input id="product" formControlName="product" autocomplete="off" placeholder="e.g. Liquid houseplant food"
          [attr.aria-invalid]="product.invalid && product.touched" aria-describedby="product-message" />
        <button type="submit" [disabled]="saving()">{{ saving() ? 'Saving…' : 'Fertilised' }}</button>
      </div>
      <p id="product-message" class="message" role="status">
        @if (product.invalid && product.touched) {
          Enter which fertiliser you used.
        } @else if (error()) {
          {{ error() }}
        }
      </p>
    </form>
  `,
  styleUrl: './inline-form.scss',
})
export class FertiliseForm {
  readonly plantId = input.required<number>();
  readonly saved = output<void>();

  private readonly plantService = inject(PlantService);
  protected readonly form = inject(NonNullableFormBuilder).group({
    product: ['', [Validators.required, notBlank]],
  });
  protected readonly product = this.form.controls.product;
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  protected save(): void {
    if (this.product.invalid) {
      this.product.markAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    this.plantService.fertilise(this.plantId(), this.product.value.trim()).subscribe({
      next: () => {
        this.saving.set(false);
        this.product.reset();
        this.saved.emit();
      },
      error: () => {
        this.saving.set(false);
        this.error.set("Couldn't save. Check your connection and try again.");
      },
    });
  }
}
