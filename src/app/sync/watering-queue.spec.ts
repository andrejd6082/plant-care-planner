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
    await queue.save(watering('b', '2026-12-20T18:00:00.000Z'));
    await queue.save(watering('a', '2026-12-20T09:00:00.000Z'));

    const afterReopening = new WateringQueue();
    expect((await afterReopening.all()).map((w) => w.id)).toEqual(['a', 'b']);
  });

  it('replaces a stored watering with the same id, e.g. when it was refused', async () => {
    const queue = new WateringQueue();
    await queue.save(watering('a', '2026-12-20T09:00:00.000Z'));
    await queue.save({ ...watering('a', '2026-12-20T09:00:00.000Z'), problem: 'This plant was removed.' });

    const stored = await new WateringQueue().all();
    expect(stored).toHaveLength(1);
    expect(stored[0].problem).toBe('This plant was removed.');
  });

  it('removes only the watering that was sent', async () => {
    const queue = new WateringQueue();
    await queue.save(watering('a', '2026-12-20T09:00:00.000Z'));
    await queue.save(watering('b', '2026-12-20T18:00:00.000Z'));

    await queue.remove('a');
    expect((await queue.all()).map((w) => w.id)).toEqual(['b']);
  });
});
