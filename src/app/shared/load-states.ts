import { Component, input, output } from '@angular/core';

// The loading and error messages every screen shows while it talks to the API.
// One place for the wording, so all screens say the same thing.

@Component({
  selector: 'app-loading',
  template: `
    <p class="state" role="status">
      Loading {{ what() }}…
      <span class="hint">
        The free server sleeps when nobody uses it. Waking it up can take 2–3 minutes,
        after that it is fast.
      </span>
    </p>
  `,
  styleUrl: './load-states.scss',
})
export class Loading {
  readonly what = input.required<string>();
}

@Component({
  selector: 'app-load-error',
  template: `
    <div class="state error" role="alert">
      <p>Couldn't load {{ what() }}. Check your connection, or the server may still be waking up.</p>
      <button type="button" (click)="retry.emit()">Try again</button>
    </div>
  `,
  styleUrl: './load-states.scss',
})
export class LoadError {
  readonly what = input.required<string>();
  readonly retry = output();
}
