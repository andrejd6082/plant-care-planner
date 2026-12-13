import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { PlantService } from '../plant.service';
import { notBlank } from '../../shared/validators';
import { Loading, LoadError } from '../../shared/load-states';

// One form for both adding a plant (/plants/new) and editing one
// (/plants/:id/edit). When the URL has an id, the form loads that plant
// into its fields and saves with PUT instead of POST.
@Component({
  selector: 'app-plant-form',
  imports: [ReactiveFormsModule, RouterLink, Loading, LoadError],
  templateUrl: './plant-form.html',
  styleUrl: './plant-form.scss',
})
export class PlantForm implements OnInit {
  // Filled from the :id in the URL; missing on /plants/new.
  readonly id = input<string>();
  protected readonly editing = computed(() => this.id() !== undefined);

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

  // Loading the plant to edit: 'loading', 'missing' (404), 'failed', or null when ready.
  protected readonly loadState = signal<'loading' | 'missing' | 'failed' | null>(null);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    if (this.editing()) this.load();
  }

  protected load(): void {
    this.loadState.set('loading');
    this.plantService.get(Number(this.id())).subscribe({
      next: (plant) => {
        this.form.patchValue(plant);
        this.loadState.set(null);
      },
      error: (err: HttpErrorResponse) => this.loadState.set(err.status === 404 ? 'missing' : 'failed'),
    });
  }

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
    const plant = {
      ...value,
      name: value.name.trim(),
      species: value.species.trim(),
      room: value.room.trim(),
    };
    this.saving.set(true);
    this.error.set(null);
    const request = this.editing()
      ? this.plantService.update(Number(this.id()), plant)
      : this.plantService.add(plant);
    request.subscribe({
      // Open the plant's page, so the user sees what was saved.
      next: (saved) => this.router.navigate(['/plants', saved.id]),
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
