import { HttpErrorResponse } from '@angular/common/http';
import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { PlantService } from '../plants/plant.service';
import { parseApiTime } from '../core/api-time';
import { QueuedWatering, WateringQueue } from './watering-queue';

// waiting: saved on this device, the API doesn't have it yet
// sent:    the API has it
// refused: the API will never accept it, "problem" says why. It stays on the
//          device until the user has read the message and dismissed it
export interface WateringEntry extends QueuedWatering {
  status: 'waiting' | 'sent' | 'refused';
}

const RETRY_MS = 30_000;
const DAY_MS = 24 * 60 * 60 * 1000;

// Logs waterings so that none gets lost when the connection or the server is
// down. Every watering is stored on the device first and sent second. If
// sending fails, it stays stored and is tried again later.
@Injectable({ providedIn: 'root' })
export class WateringSync {
  private readonly plants = inject(PlantService);
  private readonly queue = inject(WateringQueue);
  private readonly destroyRef = inject(DestroyRef);

  private readonly entries = signal<WateringEntry[]>([]);
  readonly waiting = computed(() => this.entries().filter((e) => e.status === 'waiting'));
  readonly refused = computed(() => this.entries().filter((e) => e.status === 'refused'));
  // Goes up with every watering the API accepts, so screens know to reload.
  readonly sentCount = signal(0);
  readonly sending = signal(false);
  // True if the browser refused to store a watering (e.g. private browsing).
  // It is then only in memory and is lost if the tab closes before it is sent.
  readonly storageFailed = signal(false);

  // Called once when the app opens: picks up waterings from last time, and
  // tries again when the connection returns and every 30 seconds. The timer is
  // needed because the browser can be online while our server is still asleep.
  async start(): Promise<void> {
    const retry = () => void this.send();
    window.addEventListener('online', retry);
    const timer = setInterval(retry, RETRY_MS);
    this.destroyRef.onDestroy(() => {
      window.removeEventListener('online', retry);
      clearInterval(timer);
    });

    try {
      const stored = await this.queue.all();
      this.entries.update((entries) => {
        const known = new Set(entries.map((e) => e.id));
        const fromLastTime = stored.filter((w) => !known.has(w.id));
        return [
          ...fromLastTime.map((w) => ({ ...w, status: w.problem ? ('refused' as const) : ('waiting' as const) })),
          ...entries,
        ];
      });
    } catch {
      // No storage, so there is nothing from last time. log() reports it if
      // a new watering can't be stored either.
    }
    await this.send();
  }

  async log(watering: Omit<QueuedWatering, 'id' | 'wateredAt'>): Promise<void> {
    const queued: QueuedWatering = {
      ...watering,
      id: crypto.randomUUID(),
      wateredAt: new Date().toISOString(),
    };
    // Replaces an older sent entry of this plant. A refused one stays until it
    // is dismissed, otherwise its message could disappear unread.
    this.entries.update((entries) => [
      ...entries.filter((e) => e.plantId !== queued.plantId || e.status !== 'sent'),
      { ...queued, status: 'waiting' },
    ]);
    try {
      await this.queue.save(queued);
    } catch {
      this.storageFailed.set(true);
    }
    await this.send();
  }

  // The last watering logged on this device for a plant in the past 24 hours
  // (the API allows one per 24 hours), so a screen can show what happened to it.
  latestFor(plantId: number): WateringEntry | undefined {
    const dayAgo = Date.now() - DAY_MS;
    return this.entries()
      .filter((e) => e.plantId === plantId && Date.parse(e.wateredAt) > dayAgo)
      .at(-1);
  }

  // The user has read why a watering was refused, so it can be forgotten.
  async dismiss(id: string): Promise<void> {
    this.entries.update((entries) => entries.filter((e) => e.id !== id));
    try {
      await this.queue.remove(id);
    } catch {
      // If it stays stored, the message is shown once more next time.
    }
  }

  // Sends everything that is waiting, one at a time. The list is read again on
  // every round, so a watering logged while sending is included.
  async send(): Promise<void> {
    if (this.sending()) return;
    this.sending.set(true);
    const tried = new Set<string>();
    let next: WateringEntry | undefined;
    while ((next = this.waiting().find((e) => !tried.has(e.id)))) {
      tried.add(next.id);
      const reachable = await this.sendOne(next);
      if (!reachable) break; // the others would fail the same way
    }
    this.sending.set(false);
  }

  // Returns false if the API could not be reached at all.
  private async sendOne(entry: WateringEntry): Promise<boolean> {
    const { plantId, wateredBy, wateredAt, notes } = entry;
    try {
      await firstValueFrom(this.plants.water(plantId, { wateredBy, wateredAt, ...(notes && { notes }) }));
      await this.finish(entry, { status: 'sent' });
      return true;
    } catch (error) {
      const status = error instanceof HttpErrorResponse ? error.status : 0;
      if (status === 409) return this.resolveConflict(entry);
      if (status === 404) {
        await this.finish(entry, { status: 'refused', problem: 'This plant was removed.' });
      } else if (status === 400) {
        await this.finish(entry, {
          status: 'refused',
          problem: "The server didn't accept it. Check the date and time on this device.",
        });
      }
      // Anything else (no connection, server error) can pass, so it stays waiting.
      return status !== 0;
    }
  }

  // 409 means there is a watering within 24 hours of this one. It can be our
  // own: the API saved it, but the connection dropped before its answer reached
  // us, so we sent it again. Same person and same time means it is ours.
  private async resolveConflict(entry: WateringEntry): Promise<boolean> {
    try {
      const page = await firstValueFrom(this.plants.recentWaterings(entry.plantId));
      const ours = page.content.some(
        (w) =>
          w.wateredBy === entry.wateredBy &&
          parseApiTime(w.wateredAt).getTime() === Date.parse(entry.wateredAt),
      );
      await this.finish(
        entry,
        ours
          ? { status: 'sent' }
          : { status: 'refused', problem: 'Already watered within 24 hours, so it was not added.' },
      );
      return true;
    } catch {
      return false; // can't tell yet, so it stays waiting
    }
  }

  private async finish(entry: WateringEntry, result: Pick<WateringEntry, 'status' | 'problem'>): Promise<void> {
    try {
      if (result.status === 'refused') {
        const { status, ...watering } = entry;
        await this.queue.save({ ...watering, problem: result.problem });
      } else {
        await this.queue.remove(entry.id);
      }
    } catch {
      // It then stays stored as waiting and is sent again next time. The API
      // gives the same answer, and resolveConflict recognises our own watering.
    }
    this.entries.update((entries) => entries.map((e) => (e.id === entry.id ? { ...e, ...result } : e)));
    if (result.status === 'sent') this.sentCount.update((count) => count + 1);
  }
}
