import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Today } from './today';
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

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [Today],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    backend = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Today);
    fixture.detectChanges();
  });

  afterEach(() => backend.verify());

  it('shows the plants from the needs-watering report, most overdue first', async () => {
    await loadPlants([
      plant({ id: 1, name: 'Fern', lastWateredAt: '2026-12-01T08:00:00', recommendedDaysBetweenWater: 3 }),
      plant({ id: 2, name: 'Cactus', lastWateredAt: null }),
    ]);
    const names = [...page().querySelectorAll('li h3')].map((h) => h.textContent);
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
    await loadPlants([plant({ id: 5 })]);

    button().click();
    TestBed.tick();
    const req = backend.expectOne(`${environment.apiUrl}/plants/5/waterings`);
    expect(req.request.body).toEqual({ wateredBy: 'Mom' });

    req.flush({}, { status: 201, statusText: 'Created' });
    TestBed.tick();
    backend.expectOne(summaryUrl).flush({ totalActivePlants: 8, wateringEventsLast7Days: 6 });
    await fixture.whenStable();
    expect(text()).toContain('Watered by Mom');
    expect(text()).toContain('6 waterings in the last 7 days');
  });

  it('explains the 24-hour rule when the API says 409', async () => {
    TestBed.inject(HouseholdService).choose('Dad');
    await loadPlants([plant({ id: 5 })]);

    button().click();
    TestBed.tick();
    backend
      .expectOne(`${environment.apiUrl}/plants/5/waterings`)
      .flush({ error: 'Plant was already watered' }, { status: 409, statusText: 'Conflict' });
    await fixture.whenStable();
    expect(text()).toContain('Already watered in the last 24 hours');
    expect(button().disabled).toBe(false);
  });
});
