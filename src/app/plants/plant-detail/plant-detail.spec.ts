import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { PlantDetail } from './plant-detail';
import { Plant } from '../plant';
import { environment } from '../../../environments/environment';

const plantUrl = `${environment.apiUrl}/plants/1`;
const historyUrl = `${environment.apiUrl}/plants/1/waterings?size=50&sort=wateredAt,desc`;

const monstera: Plant = {
  id: 1,
  name: 'Monstera',
  species: 'Monstera deliciosa',
  room: 'Living Room',
  recommendedDaysBetweenWater: 7,
  lastWateredAt: '2026-12-08T00:10:43',
  lastWateredBy: 'Andrej',
  lastFertilisedAt: null,
  createdAt: '2026-11-22T20:10:09',
  needsWatering: false,
};

describe('PlantDetail', () => {
  let fixture: ComponentFixture<PlantDetail>;
  let backend: HttpTestingController;
  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [PlantDetail],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    backend = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(PlantDetail);
    fixture.componentRef.setInput('id', '1');
    fixture.detectChanges();
  });

  afterEach(() => backend.verify());

  it('shows the plant and its history, newest first as the API sends it', async () => {
    backend.expectOne(plantUrl).flush(monstera);
    backend.expectOne(historyUrl).flush({
      content: [
        { id: 2, wateredAt: '2026-12-08T00:10:43', wateredBy: 'Andrej', notes: null },
        { id: 1, wateredAt: '2026-12-01T08:00:00', wateredBy: 'Mom', notes: 'Leaves looked dry' },
      ],
      totalElements: 2,
    });
    await fixture.whenStable();

    expect(text()).toContain('Monstera');
    expect(text()).toContain('Living Room');
    expect(text()).toContain('7 days');
    expect(text()).toContain('Next watering');
    const by = [...(fixture.nativeElement as HTMLElement).querySelectorAll('.by')].map((e) => e.textContent);
    expect(by).toEqual(['Andrej', 'Mom']);
    expect(text()).toContain('Leaves looked dry');
  });

  it('says when a plant was never watered', async () => {
    backend.expectOne(plantUrl).flush({ ...monstera, lastWateredAt: null, needsWatering: true });
    backend.expectOne(historyUrl).flush({ content: [], totalElements: 0 });
    await fixture.whenStable();

    expect(text()).toContain('Never watered');
    expect(text()).toContain('Not watered yet');
  });

  it('tells a missing plant apart from a connection problem', async () => {
    backend.expectOne(plantUrl).flush({ error: 'Plant not found' }, { status: 404, statusText: 'Not Found' });
    backend.expectOne(historyUrl).flush({ error: 'Plant not found' }, { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();

    expect(text()).toContain("This plant doesn't exist");
    expect(text()).not.toContain('Try again');
  });

  it('offers to try again when the server cannot be reached', async () => {
    backend.expectOne(plantUrl).flush('down', { status: 503, statusText: 'Unavailable' });
    backend.expectOne(historyUrl).flush('down', { status: 503, statusText: 'Unavailable' });
    await fixture.whenStable();

    expect(text()).toContain("Couldn't load the plant");
    expect(text()).toContain('Try again');
  });
});
