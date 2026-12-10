import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { PlantList } from './plant-list';
import { Plant } from '../plant';
import { environment } from '../../../environments/environment';

const url = `${environment.apiUrl}/plants?size=100`;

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
    needsWatering: false,
    ...overrides,
  };
}

describe('PlantList', () => {
  let fixture: ComponentFixture<PlantList>;
  let backend: HttpTestingController;

  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  async function respond(body: object) {
    backend.expectOne(url).flush(body);
    await fixture.whenStable();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [PlantList],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    backend = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(PlantList);
    fixture.detectChanges();
  });

  afterEach(() => backend.verify());

  it('says it is loading and that the server may be waking up', async () => {
    expect(text()).toContain('Loading plants');
    expect(text()).toContain('2–3 minutes');
    await respond({ content: [], totalElements: 0 });
  });

  it('shows an empty message when there are no plants', async () => {
    await respond({ content: [], totalElements: 0 });
    expect(text()).toContain('No plants yet');
  });

  it('shows an error with a retry button that loads again', async () => {
    backend.expectOne(url).flush('down', { status: 503, statusText: 'Unavailable' });
    await fixture.whenStable();
    expect(text()).toContain("Couldn't load the plants");

    (fixture.nativeElement as HTMLElement).querySelector('button')!.click();
    // Not whenStable(): the page is not stable while the new request is open.
    TestBed.tick();
    await respond({ content: [plant({})], totalElements: 1 });
    expect(text()).toContain('Monstera');
  });

  it('lists thirsty plants first and shows who watered last', async () => {
    await respond({
      content: [
        plant({ id: 1, name: 'Aloe', lastWateredAt: '2026-12-01T09:00:00', lastWateredBy: 'Mom' }),
        plant({ id: 2, name: 'Fern', needsWatering: true }),
      ],
      totalElements: 2,
    });

    const names = [...(fixture.nativeElement as HTMLElement).querySelectorAll('h3')].map((h) => h.textContent);
    expect(names).toEqual(['Fern', 'Aloe']);
    expect(text()).toContain('Needs water');
    expect(text()).toContain('by Mom');
    expect(text()).toContain('Never watered');
  });
});
