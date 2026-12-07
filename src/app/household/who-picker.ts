import { Component, inject } from '@angular/core';
import { HouseholdService, MEMBERS } from './household.service';

// "Who is watering?" as a group of radio buttons: a real form control, so it
// works with the keyboard (arrow keys) and screen readers out of the box.
@Component({
  selector: 'app-who-picker',
  template: `
    <fieldset>
      <legend>Who is watering?</legend>
      @for (member of members; track member) {
        <label>
          <input
            type="radio"
            name="who"
            [value]="member"
            [checked]="household.current() === member"
            (change)="household.choose(member)"
          />
          {{ member }}
        </label>
      }
    </fieldset>
  `,
  styles: `
    fieldset {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin: 0 0 1rem;
      padding: 0.75rem;
      border: 1px solid #ccd5cc;
      border-radius: 0.5rem;
    }
    legend {
      padding: 0 0.25rem;
      font-weight: 600;
    }
    label {
      display: flex;
      align-items: center;
      gap: 0.35rem;
      padding: 0.4rem 0.75rem;
      border-radius: 1rem;
      background: var(--surface);
      cursor: pointer;
    }
    label:has(input:checked) {
      background: var(--accent);
      color: #fff;
    }
  `,
})
export class WhoPicker {
  protected readonly household = inject(HouseholdService);
  protected readonly members = MEMBERS;
}
