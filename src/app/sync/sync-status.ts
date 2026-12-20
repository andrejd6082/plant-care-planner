import { Component, computed, effect, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { WateringSync } from './watering-sync';

// A bar at the bottom of every screen with the waterings the API doesn't have
// yet, and the ones it refused. Shown only when there is something to say.
@Component({
  selector: 'app-sync-status',
  imports: [DatePipe],
  template: `
    <div class="bar" role="status">
      @if (showWaiting()) {
        @let count = sync.waiting().length;
        <div class="item">
          <p>
            {{ count }} {{ count === 1 ? 'watering' : 'waterings' }} waiting to sync.
            @if (sync.storageFailed()) {
              This browser can't store them, so keep this page open.
            } @else {
              Saved on this device.
            }
          </p>
          <button type="button" [disabled]="sync.sending()" (click)="sync.send()">
            {{ sync.sending() ? 'Sending…' : 'Send now' }}
          </button>
        </div>
      }
      @for (entry of sync.refused(); track entry.id) {
        <div class="item refused">
          <p>
            <strong>{{ entry.plantName }}</strong>
            ({{ entry.wateredBy }}, {{ entry.wateredAt | date: 'd MMM, HH:mm' }}): {{ entry.problem }}
          </p>
          <button type="button" (click)="sync.dismiss(entry.id)">
            OK <span class="visually-hidden">, hide the message about {{ entry.plantName }}</span>
          </button>
        </div>
      }
    </div>
  `,
  styles: `
    :host {
      position: sticky;
      bottom: 0;
      display: block;
    }

    .item {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem 1rem;
      /* The free room on the right is for Netlify's badge, which would cover the button. */
      padding: 0.6rem 10rem 0.6rem 1rem;
      border-top: 3px solid var(--warning);
      background: var(--surface);
    }

    .refused {
      border-top-color: var(--danger);
    }

    p {
      margin: 0;
    }

    button {
      flex-shrink: 0;
    }

    button:disabled {
      opacity: 0.6;
      cursor: default;
    }
  `,
})
export class SyncStatus {
  protected readonly sync = inject(WateringSync);

  // With a fast server a watering waits only a moment. Showing the bar after
  // one second keeps it from flashing on every tap.
  private readonly hasWaiting = computed(() => this.sync.waiting().length > 0);
  protected readonly showWaiting = signal(false);

  constructor() {
    effect((onCleanup) => {
      if (!this.hasWaiting()) {
        this.showWaiting.set(false);
        return;
      }
      const timer = setTimeout(() => this.showWaiting.set(true), 1000);
      onCleanup(() => clearTimeout(timer));
    });
  }
}
