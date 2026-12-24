import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Today } from './today';
import { loadSavedList, saveList } from './saved-list';
import { WateringQueue } from '../sync/watering-queue';
import { Plant } from '../plants/plant';
import { HouseholdService } from '../household/household.service';
import { environment } from '../../environments/environment';

const reportUrl = `${environment.apiUrl}/reports/needs-watering?size=100`;
const summaryUrl = `${environment.apiUrl}/reports/summary`;

function plant(overrides: Partial<Plant>): Plant {
  return {
    id: 1,
    name: 'Monstera',
    species: 'Monstera deliciosa',
    room: 'Living Room',
    recommendedDaysBetweenWater: 7,
    lastWateredAt: null,
    lastWateredBy: null,
    lastFertilisedAt: null,
    createdAt: '2026-11-22T20:10:09',
    needsWatering: true,
    ...overrides,
  };
}

describe('Today', () => {
  let fixture: ComponentFixture<Today>;
  let backend: HttpTestingController;
  const page = () => fixture.nativeElement as HTMLElement;
  const text = () => page().textContent ?? '';
  const button = () => page().querySelector<HTMLButtonElement>('li button')!;

  async function loadPlants(plants: Plant[]) {
    backend.expectOne(reportUrl).flush({ content: plants, totalElements: plants.length });
    backend.expectOne(summaryUrl).flush({ totalActivePlants: 8, wateringEventsLast7Days: 5 });
    await fixture.whenStable();
  }

  // A tap stores the watering first, so the request follows a moment later.
  const request = (url: string) => vi.waitFor(() => backend.expectOne(url));

  function open() {
    fixture = TestBed.createComponent(Today);
    fixture.detectChanges();
  }

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [Today],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        // The real queue has its own tests; here it only has to accept things.
        { provide: WateringQueue, useValue: { save: async () => {}, remove: async () => {} } },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    open();
  });

  afterEach(() => backend.verify());

  it('shows the plants from the needs-watering report, most overdue first', async () => {
    await loadPlants([
      plant({ id: 1, name: 'Fern', lastWateredAt: '2026-12-01T08:00:00', recommendedDaysBetweenWater: 3 }),
      plant({ id: 2, name: 'Cactus', lastWateredAt: null }),
    ]);
    const names = [...page().querySelectorAll('li h3')].map((h) => h.lastChild?.textContent?.trim());
    expect(names).toEqual(['Cactus', 'Fern']);
  });

  it('shows the household summary', async () => {
    await loadPlants([plant({})]);
    expect(text()).toContain('8 plants · 5 waterings in the last 7 days');
  });

  it('says so when nothing needs water', async () => {
    await loadPlants([]);
    expect(text()).toContain('Nothing needs water today');
  });

  it('cannot log a watering until someone is picked', async () => {
    await loadPlants([plant({})]);
    expect(button().disabled).toBe(true);
    expect(text()).toContain('Pick who is watering');
  });

  it('logs a watering under the picked name and confirms it', async () => {
    TestBed.inject(HouseholdService).choose('Mom');
    await loadPlants([plant({ id: 5 }), plant({ id: 6, name: 'Fern' })]);

    button().click();
    const req = await request(`${environment.apiUrl}/plants/5/waterings`);
    expect(req.request.body).toEqual({ wateredBy: 'Mom', wateredAt: expect.stringMatching(/Z$/) });

    req.flush({}, { status: 201, statusText: 'Created' });
    (await request(summaryUrl)).flush({ totalActivePlants: 8, wateringEventsLast7Days: 6 });
    await fixture.whenStable();
    expect(text()).toContain('Watered by Mom');
    expect(text()).toContain('6 waterings in the last 7 days');
    // The saved copy no longer offers the plant that was just watered.
    expect(loadSavedList()?.plants.map((p) => p.id)).toEqual([6]);
  });

  it('explains the 24-hour rule when the API says 409', async () => {
    TestBed.inject(HouseholdService).choose('Dad');
    await loadPlants([plant({ id: 5 })]);

    button().click();
    (await request(`${environment.apiUrl}/plants/5/waterings`)).flush(null, { status: 409, statusText: 'Conflict' });
    (await request(`${environment.apiUrl}/plants/5/waterings?size=60&sort=wateredAt,desc`)).flush({
      content: [{ id: 1, wateredAt: '2026-12-20T08:00:00', wateredBy: 'Mom', notes: null }],
      totalElements: 1,
    });
    await vi.waitFor(() => expect(text()).toContain('Already watered within 24 hours'));
    expect(button().disabled).toBe(false);
  });

  it('keeps a watering on the device when the API cannot be reached', async () => {
    TestBed.inject(HouseholdService).choose('Mom');
    await loadPlants([plant({ id: 5 })]);

    button().click();
    (await request(`${environment.apiUrl}/plants/5/waterings`)).error(new ProgressEvent('error'));
    await fixture.whenStable();
    expect(text()).toContain('Saved on this device');
    expect(button()).toBeNull();
  });

  it('shows the list from last time while the API cannot be reached', async () => {
    await loadPlants([]);
    saveList([plant({ name: 'Fern' })]);
    open();
    await vi.waitFor(() => expect(text()).toContain('Waking up the server'));
    expect(text()).toContain('Fern');

    backend.expectOne(reportUrl).error(new ProgressEvent('error'));
    backend.expectOne(summaryUrl).error(new ProgressEvent('error'));
    await fixture.whenStable();
    expect(text()).toContain("Can't reach the server.");
    expect(text()).toContain('Fern');
  });
});
