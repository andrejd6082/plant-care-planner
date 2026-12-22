import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { PlantService } from '../plants/plant.service';
import { NewWatering } from '../plants/plant';
import { QueuedWatering, WateringQueue } from './watering-queue';
import { WateringSync } from './watering-sync';

const basil = { plantId: 2, plantName: 'Basil', wateredBy: 'Mom' };
const fails = (status: number) => throwError(() => new HttpErrorResponse({ status }));

describe('WateringSync', () => {
  let stored: Map<string, QueuedWatering>;
  let water: ReturnType<typeof vi.fn<(id: number, w: NewWatering) => Observable<unknown>>>;
  let recentWaterings: ReturnType<typeof vi.fn<(id: number) => Observable<unknown>>>;
  let sync: WateringSync;

  beforeEach(() => {
    stored = new Map();
    water = vi.fn(() => of({}));
    recentWaterings = vi.fn(() => of({ content: [], totalElements: 0 }));
    TestBed.configureTestingModule({
      providers: [
        { provide: PlantService, useValue: { water, recentWaterings } },
        {
          provide: WateringQueue,
          useValue: {
            save: async (w: QueuedWatering) => void stored.set(w.id, w),
            all: async () => [...stored.values()],
            remove: async (id: string) => void stored.delete(id),
          },
        },
      ],
    });
    sync = TestBed.inject(WateringSync);
  });

  it('stores a watering before sending it, and removes it once the API has it', async () => {
    water.mockImplementation(() => {
      expect(stored.size).toBe(1);
      return of({});
    });
    await sync.log(basil);
    expect(water).toHaveBeenCalledOnce();
    expect(stored.size).toBe(0);
    expect(sync.latestFor(2)?.status).toBe('sent');
  });

  it('keeps a watering while offline and later sends it with its original time', async () => {
    water.mockImplementation(() => fails(0));
    await sync.log(basil);
    expect(sync.waiting()).toHaveLength(1);
    expect(stored.size).toBe(1);
    const tappedAt = sync.waiting()[0].wateredAt;

    water.mockImplementation(() => of({}));
    await sync.send();
    expect(water).toHaveBeenLastCalledWith(2, { wateredBy: 'Mom', wateredAt: tappedAt });
    expect(sync.waiting()).toHaveLength(0);
    expect(stored.size).toBe(0);
  });

  it('sends waterings left over from the last visit, also when the connection returns', async () => {
    stored.set('old', { ...basil, id: 'old', wateredAt: '2026-12-19T08:00:00.000Z' });
    water.mockImplementation(() => fails(0));
    await sync.start();
    expect(sync.waiting()).toHaveLength(1);

    water.mockImplementation(() => of({}));
    window.dispatchEvent(new Event('online'));
    await vi.waitFor(() => expect(stored.size).toBe(0));
  });

  it('keeps a watering when the server has an error', async () => {
    water.mockImplementation(() => fails(503));
    await sync.log(basil);
    expect(sync.waiting()).toHaveLength(1);
  });

  it('refuses a watering when someone else already watered the plant', async () => {
    water.mockImplementation(() => fails(409));
    recentWaterings.mockReturnValue(
      of({ content: [{ id: 1, wateredAt: '2026-12-20T08:00:00', wateredBy: 'Dad', notes: null }] }),
    );
    await sync.log(basil);
    expect(sync.refused()[0].problem).toContain('Already watered within 24 hours');
    expect(sync.waiting()).toHaveLength(0);
  });

  it('counts a 409 as sent when the watering in the API is our own', async () => {
    water.mockImplementation((_id, w) => {
      const saved = { id: 1, wateredAt: w.wateredAt.replace('Z', ''), wateredBy: 'Mom', notes: null };
      recentWaterings.mockReturnValue(of({ content: [saved] }));
      return fails(409);
    });
    await sync.log(basil);
    expect(sync.latestFor(2)?.status).toBe('sent');
    expect(sync.refused()).toHaveLength(0);
  });

  it('does not get stuck on a plant that was removed', async () => {
    water.mockImplementation((id) => (id === 2 ? fails(404) : of({})));
    stored.set('a', { ...basil, id: 'a', wateredAt: '2026-12-19T08:00:00.000Z' });
    stored.set('b', { ...basil, id: 'b', plantId: 3, wateredAt: '2026-12-19T09:00:00.000Z' });
    await sync.start();
    expect(sync.refused().map((e) => e.id)).toEqual(['a']);
    expect(sync.waiting()).toHaveLength(0);
  });

  it('still sends when the browser cannot store anything, and says so', async () => {
    vi.spyOn(TestBed.inject(WateringQueue), 'save').mockRejectedValue(new Error('blocked'));
    await sync.log(basil);
    expect(water).toHaveBeenCalledOnce();
    expect(sync.storageFailed()).toBe(true);
  });

  describe('retries', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('tries again every 30 seconds until the server answers, then stops', async () => {
      await sync.start();
      water.mockImplementation(() => fails(0));
      await sync.log(basil);
      expect(water).toHaveBeenCalledTimes(1);

      await vi.advanceTimersByTimeAsync(30_000);
      expect(water).toHaveBeenCalledTimes(2);
      expect(sync.waiting()).toHaveLength(1);

      water.mockImplementation(() => of({}));
      await vi.advanceTimersByTimeAsync(30_000);
      expect(sync.waiting()).toHaveLength(0);

      await vi.advanceTimersByTimeAsync(60_000);
      expect(water).toHaveBeenCalledTimes(3);
    });
  });

  it('does not send a watering twice when two retries start together', async () => {
    const answer = new Subject<unknown>();
    water.mockReturnValue(answer);
    const logging = sync.log(basil);
    await vi.waitFor(() => expect(water).toHaveBeenCalledOnce());

    await sync.send(); // e.g. "Send now" while the first request still runs
    answer.next({});
    await logging;
    expect(water).toHaveBeenCalledOnce();
  });

  describe('rejected waterings', () => {
    const rejected = { ...basil, id: 'r', wateredAt: '2026-12-19T08:00:00.000Z', problem: 'This plant was removed.' };

    it('stores the reason, so it can still be read after the app is reopened', async () => {
      water.mockImplementation(() => fails(404));
      await sync.log(basil);
      expect([...stored.values()].map((w) => w.problem)).toEqual(['This plant was removed.']);
    });

    it('shows one from last time without sending it again', async () => {
      stored.set('r', rejected);
      await sync.start();
      expect(sync.refused().map((e) => e.problem)).toEqual(['This plant was removed.']);
      expect(water).not.toHaveBeenCalled();
    });

    it('keeps it when the plant is watered again, and forgets it when dismissed', async () => {
      stored.set('r', rejected);
      await sync.start();
      await sync.log(basil);
      expect(sync.refused()).toHaveLength(1);

      await sync.dismiss('r');
      expect(sync.refused()).toHaveLength(0);
      expect(stored.size).toBe(0);
    });

    it('explains a 400, e.g. when the clock of the device is wrong', async () => {
      water.mockImplementation(() => fails(400));
      await sync.log(basil);
      expect(sync.refused()[0].problem).toContain('Check the date and time');
    });
  });

  describe('temporary ids', () => {
    it('gives every watering its own id and never sends it to the API', async () => {
      water.mockImplementation(() => fails(0));
      await sync.log(basil);
      await sync.log({ ...basil, plantId: 3, plantName: 'Orchid' });

      const ids = sync.waiting().map((e) => e.id);
      expect(new Set(ids).size).toBe(2);
      expect([...stored.keys()]).toEqual(ids);
      for (const [, body] of water.mock.calls) expect(body).not.toHaveProperty('id');
    });

    it('does not list a watering twice when it is logged before the stored ones are read', async () => {
      water.mockImplementation(() => fails(0));
      await sync.log(basil);
      await sync.start(); // reads the same watering from the device
      expect(sync.waiting()).toHaveLength(1);
    });

    it('removes only the right one when two plants wait and one is accepted', async () => {
      water.mockImplementation((id) => (id === 2 ? of({}) : fails(503)));
      stored.set('a', { ...basil, id: 'a', wateredAt: '2026-12-19T08:00:00.000Z' });
      stored.set('b', { ...basil, id: 'b', plantId: 3, wateredAt: '2026-12-19T09:00:00.000Z' });
      await sync.start();
      expect([...stored.keys()]).toEqual(['b']);
      expect(sync.waiting().map((e) => e.id)).toEqual(['b']);
    });
  });
});
