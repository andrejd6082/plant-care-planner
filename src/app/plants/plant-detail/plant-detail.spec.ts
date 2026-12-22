import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { PlantDetail } from './plant-detail';
import { Plant } from '../plant';
import { environment } from '../../../environments/environment';
import { WateringQueue } from '../../sync/watering-queue';
import { HouseholdService } from '../../household/household.service';

const plantUrl = `${environment.apiUrl}/plants/1`;
const historyUrl = `${environment.apiUrl}/plants/1/waterings?size=50&sort=wateredAt,desc`;
const fertilisingsUrl = `${environment.apiUrl}/plants/1/fertilisations?size=50&sort=fertilisedAt,desc`;
const empty = { content: [], totalElements: 0 };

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
    localStorage.clear(); // nobody picked in "Who is watering?"
    TestBed.configureTestingModule({
      imports: [PlantDetail],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: WateringQueue, useValue: { save: async () => {}, remove: async () => {} } },
      ],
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
    backend.expectOne(fertilisingsUrl).flush(empty);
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
    backend.expectOne(historyUrl).flush(empty);
    backend.expectOne(fertilisingsUrl).flush(empty);
    await fixture.whenStable();

    expect(text()).toContain('Never watered');
    expect(text()).toContain('Not watered yet');
  });

  it('tells a missing plant apart from a connection problem', async () => {
    backend.expectOne(plantUrl).flush({ error: 'Plant not found' }, { status: 404, statusText: 'Not Found' });
    backend.expectOne(historyUrl).flush({ error: 'Plant not found' }, { status: 404, statusText: 'Not Found' });
    backend.expectOne(fertilisingsUrl).flush({ error: 'Plant not found' }, { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();

    expect(text()).toContain("This plant doesn't exist");
    expect(text()).not.toContain('Try again');
  });

  it('offers to try again when the server cannot be reached', async () => {
    backend.expectOne(plantUrl).flush('down', { status: 503, statusText: 'Unavailable' });
    backend.expectOne(historyUrl).flush('down', { status: 503, statusText: 'Unavailable' });
    backend.expectOne(fertilisingsUrl).flush('down', { status: 503, statusText: 'Unavailable' });
    await fixture.whenStable();

    expect(text()).toContain("Couldn't load the plant");
    expect(text()).toContain('Try again');
  });

  it('logs a fertilising, then reloads the plant and the fertilising history', async () => {
    backend.expectOne(plantUrl).flush(monstera);
    backend.expectOne(historyUrl).flush(empty);
    backend.expectOne(fertilisingsUrl).flush(empty);
    await fixture.whenStable();
    expect(text()).toContain('Not fertilised yet');

    const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('#product')!;
    input.value = ' Liquid houseplant food ';
    input.dispatchEvent(new Event('input'));
    (fixture.nativeElement as HTMLElement).querySelector('app-fertilise-form form')!.dispatchEvent(new Event('submit'));

    const post = backend.expectOne(`${environment.apiUrl}/plants/1/fertilisations`);
    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual({ productUsed: 'Liquid houseplant food' });
    post.flush({ id: 5, fertilisedAt: '2026-12-13T13:00:00', productUsed: 'Liquid houseplant food' });
    TestBed.tick();

    backend.expectOne(plantUrl).flush({ ...monstera, lastFertilisedAt: '2026-12-13T13:00:00' });
    backend.expectOne(fertilisingsUrl).flush({
      content: [{ id: 5, fertilisedAt: '2026-12-13T13:00:00', productUsed: 'Liquid houseplant food' }],
      totalElements: 1,
    });
    await fixture.whenStable();

    expect(text()).toContain('13 Dec 2026');
    expect(text()).toContain('Liquid houseplant food');
    expect(input.value).toBe('');
  });

  it('does not send a fertilising without the product', async () => {
    backend.expectOne(plantUrl).flush(monstera);
    backend.expectOne(historyUrl).flush(empty);
    backend.expectOne(fertilisingsUrl).flush(empty);
    await fixture.whenStable();

    (fixture.nativeElement as HTMLElement).querySelector('app-fertilise-form form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    backend.expectNone(`${environment.apiUrl}/plants/1/fertilisations`);
    expect(text()).toContain('Enter which fertiliser you used.');
  });

  it('moves the plant to another room and shows the new room', async () => {
    backend.expectOne(plantUrl).flush(monstera);
    backend.expectOne(historyUrl).flush(empty);
    backend.expectOne(fertilisingsUrl).flush(empty);
    await fixture.whenStable();

    const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('#room')!;
    input.value = 'Bedroom';
    input.dispatchEvent(new Event('input'));
    (fixture.nativeElement as HTMLElement).querySelector('app-move-room-form form')!.dispatchEvent(new Event('submit'));

    const patch = backend.expectOne(`${environment.apiUrl}/plants/1/room?room=Bedroom`);
    expect(patch.request.method).toBe('PATCH');
    patch.flush({ ...monstera, room: 'Bedroom' });
    TestBed.tick();

    backend.expectOne(plantUrl).flush({ ...monstera, room: 'Bedroom' });
    await fixture.whenStable();
    expect(text()).toContain('Bedroom');
    expect(text()).not.toContain('Living Room');
  });

  it('does not move a plant to the room it is already in', async () => {
    backend.expectOne(plantUrl).flush(monstera);
    backend.expectOne(historyUrl).flush(empty);
    backend.expectOne(fertilisingsUrl).flush(empty);
    await fixture.whenStable();

    const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('#room')!;
    input.value = 'living room';
    input.dispatchEvent(new Event('input'));
    (fixture.nativeElement as HTMLElement).querySelector('app-move-room-form form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    backend.expectNone((req) => req.url.endsWith('/room'));
    expect(text()).toContain("It's already in Living Room.");
  });

  it('deletes the plant after asking, then goes back to all plants', async () => {
    backend.expectOne(plantUrl).flush(monstera);
    backend.expectOne(historyUrl).flush(empty);
    backend.expectOne(fertilisingsUrl).flush(empty);
    await fixture.whenStable();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button.danger')!.click();

    expect(confirm).toHaveBeenCalledWith('Delete Monstera? It will disappear from the app.');
    const del = backend.expectOne(plantUrl);
    expect(del.request.method).toBe('DELETE');
    del.flush(null, { status: 204, statusText: 'No Content' });
    expect(navigate).toHaveBeenCalledWith(['/plants']);
  });

  it('does not delete when the user cancels', async () => {
    backend.expectOne(plantUrl).flush(monstera);
    backend.expectOne(historyUrl).flush(empty);
    backend.expectOne(fertilisingsUrl).flush(empty);
    await fixture.whenStable();
    vi.spyOn(window, 'confirm').mockReturnValue(false);

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button.danger')!.click();

    backend.expectNone(plantUrl);
  });

  it('links to the edit page', async () => {
    backend.expectOne(plantUrl).flush(monstera);
    backend.expectOne(historyUrl).flush(empty);
    backend.expectOne(fertilisingsUrl).flush(empty);
    await fixture.whenStable();

    const edit = (fixture.nativeElement as HTMLElement).querySelector('a.button-link')!;
    expect(edit.getAttribute('href')).toBe('/plants/1/edit');
  });

  it('logs a watering with a note, then reloads the plant and its history', async () => {
    TestBed.inject(HouseholdService).choose('Mom');
    backend.expectOne(plantUrl).flush(monstera);
    backend.expectOne(historyUrl).flush(empty);
    backend.expectOne(fertilisingsUrl).flush(empty);
    await fixture.whenStable();

    const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('#notes')!;
    input.value = 'Leaves looked dry';
    input.dispatchEvent(new Event('input'));
    (fixture.nativeElement as HTMLElement).querySelector('app-water-form form')!.dispatchEvent(new Event('submit'));

    // The watering is stored on the device first, so the request follows a moment later.
    const post = await vi.waitFor(() => backend.expectOne(`${environment.apiUrl}/plants/1/waterings`));
    expect(post.request.body).toEqual({
      wateredBy: 'Mom',
      wateredAt: expect.stringMatching(/Z$/),
      notes: 'Leaves looked dry',
    });
    post.flush({}, { status: 201, statusText: 'Created' });

    (await vi.waitFor(() => backend.expectOne(plantUrl))).flush(monstera);
    backend.expectOne(historyUrl).flush({
      content: [{ id: 9, wateredAt: '2026-12-13T13:00:00', wateredBy: 'Mom', notes: 'Leaves looked dry' }],
      totalElements: 1,
    });
    await fixture.whenStable();
    expect(text()).toContain('Leaves looked dry');
    expect(input.value).toBe('');
  });

  it('cannot log a watering until someone is picked', async () => {
    backend.expectOne(plantUrl).flush(monstera);
    backend.expectOne(historyUrl).flush(empty);
    backend.expectOne(fertilisingsUrl).flush(empty);
    await fixture.whenStable();

    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('app-water-form button')!;
    expect(button.disabled).toBe(true);
    expect(text()).toContain('Pick who is watering first.');
  });
});
