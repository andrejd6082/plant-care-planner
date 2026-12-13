import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { PlantForm } from './plant-form';
import { environment } from '../../../environments/environment';

const plantsUrl = `${environment.apiUrl}/plants`;

describe('PlantForm', () => {
  let fixture: ComponentFixture<PlantForm>;
  let backend: HttpTestingController;
  const el = () => fixture.nativeElement as HTMLElement;
  const text = () => el().textContent ?? '';

  function type(id: string, value: string) {
    const input = el().querySelector<HTMLInputElement>(`#${id}`)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
  }

  function submit() {
    el().querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  }

  function fillIn() {
    type('name', '  Fern ');
    type('species', 'Boston fern');
    type('room', 'Bathroom');
    type('days', '3');
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [PlantForm],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    backend = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(PlantForm);
    fixture.detectChanges();
  });

  afterEach(() => backend.verify());

  it('sends nothing and shows what is missing when the form is empty', () => {
    submit();

    backend.expectNone(plantsUrl);
    expect(text()).toContain('Give the plant a name.');
    expect(text()).toContain('Enter the species.');
    expect(text()).toContain('Enter the room it stands in.');
  });

  it('does not accept spaces only, or days outside 1–365', () => {
    type('name', '   ');
    type('days', '0');
    fixture.detectChanges();

    expect(text()).toContain('Give the plant a name.');
    expect(text()).toContain('Enter a number from 1 to 365.');
  });

  it('saves the plant with trimmed text and opens its page', async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fillIn();
    submit();

    const req = backend.expectOne(plantsUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      name: 'Fern',
      species: 'Boston fern',
      room: 'Bathroom',
      recommendedDaysBetweenWater: 3,
    });
    expect(el().querySelector('button')!.disabled).toBe(true);

    req.flush({ id: 7 }, { status: 201, statusText: 'Created' });
    expect(navigate).toHaveBeenCalledWith(['/plants', 7]);
  });

  it('shows an error and lets the user try again when saving fails', () => {
    fillIn();
    submit();

    backend.expectOne(plantsUrl).flush(null, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(text()).toContain("Couldn't save the plant.");
    expect(el().querySelector('button')!.disabled).toBe(false);
  });
});

describe('PlantForm when editing', () => {
  let fixture: ComponentFixture<PlantForm>;
  let backend: HttpTestingController;
  const el = () => fixture.nativeElement as HTMLElement;
  const field = (id: string) => el().querySelector<HTMLInputElement>(`#${id}`)!;
  const plantUrl = `${environment.apiUrl}/plants/2`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [PlantForm],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    backend = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(PlantForm);
    fixture.componentRef.setInput('id', '2');
    fixture.detectChanges();
  });

  afterEach(() => backend.verify());

  it('fills the form with the plant and saves the changes with PUT', async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    backend.expectOne(plantUrl).flush({
      id: 2, name: 'Kitchen Basil', species: 'Basil', room: 'Kitchen', recommendedDaysBetweenWater: 2,
      lastWateredAt: null, lastWateredBy: null, lastFertilisedAt: null, createdAt: '2026-12-13T12:48:22', needsWatering: true,
    });
    await fixture.whenStable();

    expect(el().textContent).toContain('Edit plant');
    expect(field('name').value).toBe('Kitchen Basil');
    expect(field('days').value).toBe('2');

    field('days').value = '3';
    field('days').dispatchEvent(new Event('input'));
    el().querySelector('form')!.dispatchEvent(new Event('submit'));

    const put = backend.expectOne(plantUrl);
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ name: 'Kitchen Basil', species: 'Basil', room: 'Kitchen', recommendedDaysBetweenWater: 3 });
    put.flush({ id: 2 });
    expect(navigate).toHaveBeenCalledWith(['/plants', 2]);
  });

  it('says so when the plant to edit does not exist', async () => {
    backend.expectOne(plantUrl).flush({ error: 'Plant not found' }, { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();

    expect(el().textContent).toContain("This plant doesn't exist");
    expect(el().querySelector('form')).toBeNull();
  });
});
