import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SyncStatus } from './sync-status';
import { WateringEntry, WateringSync } from './watering-sync';

const entry: WateringEntry = {
  id: 'a',
  plantId: 2,
  plantName: 'Basil',
  wateredBy: 'Mom',
  wateredAt: '2026-12-20T17:30:00.000Z',
  status: 'waiting',
};

describe('SyncStatus', () => {
  const waiting = signal<WateringEntry[]>([]);
  const refused = signal<WateringEntry[]>([]);
  const sync = { waiting, refused, sending: signal(false), storageFailed: signal(false), send: vi.fn(), dismiss: vi.fn() };

  function open() {
    TestBed.configureTestingModule({ providers: [{ provide: WateringSync, useValue: sync }] });
    const fixture = TestBed.createComponent(SyncStatus);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => {
    waiting.set([]);
    refused.set([]);
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it('shows a waiting watering only if it takes longer than a second', () => {
    waiting.set([entry]);
    const page = open();
    expect(page.textContent).not.toContain('waiting to sync');

    vi.advanceTimersByTime(1000);
    TestBed.tick();
    expect(page.textContent).toContain('1 watering waiting to sync');
    page.querySelector('button')!.click();
    expect(sync.send).toHaveBeenCalledOnce();
  });

  it('names the plant that was refused and can be dismissed', () => {
    refused.set([{ ...entry, status: 'refused', problem: 'This plant was removed.' }]);
    const page = open();
    expect(page.textContent).toContain('Basil');
    expect(page.textContent).toContain('This plant was removed.');
    page.querySelector('button')!.click();
    expect(sync.dismiss).toHaveBeenCalledWith('a');
  });
});
