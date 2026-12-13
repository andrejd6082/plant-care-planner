import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { PlantService } from '../plant.service';

// Like the API's @NotBlank: spaces alone don't count as a value.
const notBlank = Validators.pattern(/\S/);

@Component({
  selector: 'app-plant-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './plant-form.html',
  styleUrl: './plant-form.scss',
})
export class PlantForm {
  private readonly plantService = inject(PlantService);
  private readonly router = inject(Router);

  // Same rules as PlantRequest in the API (@NotBlank, 1–365 days), so
  // mistakes are caught here before anything is sent. The API checks again.
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, notBlank]],
    species: ['', [Validators.required, notBlank]],
    room: ['', [Validators.required, notBlank]],
    recommendedDaysBetweenWater: [7, [Validators.required, Validators.min(1), Validators.max(365)]],
  });

  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  // True when a field should show its error: after the user left it, or
  // after they tried to save.
  protected invalid(field: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.saving.set(true);
    this.error.set(null);
    this.plantService
      .add({
        ...value,
        name: value.name.trim(),
        species: value.species.trim(),
        room: value.room.trim(),
      })
      .subscribe({
        // Open the new plant's page, so the user sees it was saved.
        next: (plant) => this.router.navigate(['/plants', plant.id]),
        error: (err: HttpErrorResponse) => {
          this.saving.set(false);
          this.error.set(
            err.status === 400
              ? 'The server did not accept these details. Check the fields and try again.'
              : "Couldn't save the plant. Check your connection and try again.",
          );
        },
      });
  }
}
