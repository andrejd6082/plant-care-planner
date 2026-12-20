import { IDBFactory } from 'fake-indexeddb';
import 'fake-indexeddb/auto';
import { QueuedWatering, WateringQueue } from './watering-queue';

function watering(id: string, wateredAt: string): QueuedWatering {
  return { id, plantId: 1, plantName: 'Basil', wateredBy: 'Mom', wateredAt };
}

describe('WateringQueue', () => {
  beforeEach(() => {
    globalThis.indexedDB = new IDBFactory(); // an empty database for every test
  });

  it('still has the waterings after the app is opened again, oldest first', async () => {
    const queue = new WateringQueue();
    await queue.add(watering('b', '2026-12-20T18:00:00.000Z'));
    await queue.add(watering('a', '2026-12-20T09:00:00.000Z'));

    const afterReopening = new WateringQueue();
    expect((await afterReopening.all()).map((w) => w.id)).toEqual(['a', 'b']);
  });

  it('removes only the watering that was sent', async () => {
    const queue = new WateringQueue();
    await queue.add(watering('a', '2026-12-20T09:00:00.000Z'));
    await queue.add(watering('b', '2026-12-20T18:00:00.000Z'));

    await queue.remove('a');
    expect((await queue.all()).map((w) => w.id)).toEqual(['b']);
  });
});
