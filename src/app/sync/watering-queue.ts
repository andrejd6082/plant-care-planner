import { Injectable } from '@angular/core';
import { DBSchema, IDBPDatabase, openDB } from 'idb';

// A watering kept on this device: the API doesn't have it yet, or refused it.
export interface QueuedWatering {
  id: string; // made on this device, because the API hasn't given it an id yet
  plantId: number;
  plantName: string; // so messages can name the plant without asking the API
  wateredBy: string;
  wateredAt: string; // when the button was tapped, ISO time in UTC
  notes?: string;
  problem?: string; // why the API refused it; missing while it waits to be sent
}

interface PlantCareDb extends DBSchema {
  waterings: { key: string; value: QueuedWatering };
}

// Stores waterings in IndexedDB, so they survive closing the tab or the phone
// restarting. IndexedDB and not localStorage: every watering is its own record,
// so two open tabs can't overwrite each other's list.
@Injectable({ providedIn: 'root' })
export class WateringQueue {
  private db?: Promise<IDBPDatabase<PlantCareDb>>;

  // Adds a watering, or replaces the stored one with the same id.
  async save(watering: QueuedWatering): Promise<void> {
    await (await this.open()).put('waterings', watering);
  }

  // Oldest first, so they are sent in the order they happened.
  async all(): Promise<QueuedWatering[]> {
    const waterings = await (await this.open()).getAll('waterings');
    return waterings.sort((a, b) => a.wateredAt.localeCompare(b.wateredAt));
  }

  async remove(id: string): Promise<void> {
    await (await this.open()).delete('waterings', id);
  }

  private open(): Promise<IDBPDatabase<PlantCareDb>> {
    this.db ??= openDB<PlantCareDb>('plant-care', 1, {
      upgrade: (db) => {
        db.createObjectStore('waterings', { keyPath: 'id' });
      },
    });
    return this.db;
  }
}
