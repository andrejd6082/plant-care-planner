import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PlantService } from './plant.service';
import { environment } from '../../environments/environment';

describe('PlantService.water', () => {
  it('posts who watered and when to the plant\'s waterings', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const backend = TestBed.inject(HttpTestingController);

    TestBed.inject(PlantService).water(3, { wateredBy: 'Mom', wateredAt: '2026-12-20T17:30:00.000Z' }).subscribe();

    const req = backend.expectOne(`${environment.apiUrl}/plants/3/waterings`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ wateredBy: 'Mom', wateredAt: '2026-12-20T17:30:00.000Z' });
    req.flush({});
    backend.verify();
  });
});

describe('PlantService.add', () => {
  it('posts the new plant to /plants', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const backend = TestBed.inject(HttpTestingController);
    const plant = { name: 'Fern', species: 'Boston fern', room: 'Bathroom', recommendedDaysBetweenWater: 3 };

    TestBed.inject(PlantService).add(plant).subscribe();

    const req = backend.expectOne(`${environment.apiUrl}/plants`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(plant);
    req.flush({});
    backend.verify();
  });
});

describe('PlantService.fertilise', () => {
  it('posts the product used to the plant\'s fertilisations', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const backend = TestBed.inject(HttpTestingController);

    TestBed.inject(PlantService).fertilise(2, 'Liquid fertiliser').subscribe();

    const req = backend.expectOne(`${environment.apiUrl}/plants/2/fertilisations`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ productUsed: 'Liquid fertiliser' });
    req.flush({});
    backend.verify();
  });
});

describe('PlantService.moveRoom', () => {
  it('patches the room as a query parameter', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const backend = TestBed.inject(HttpTestingController);

    TestBed.inject(PlantService).moveRoom(4, 'Living Room').subscribe();

    const req = backend.expectOne(`${environment.apiUrl}/plants/4/room?room=Living%20Room`);
    expect(req.request.method).toBe('PATCH');
    req.flush({});
    backend.verify();
  });
});

describe('PlantService.update and remove', () => {
  it('puts all fields to /plants/{id}, and deletes with DELETE', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const backend = TestBed.inject(HttpTestingController);
    const service = TestBed.inject(PlantService);
    const plant = { name: 'Fern', species: 'Boston fern', room: 'Bathroom', recommendedDaysBetweenWater: 4 };

    service.update(5, plant).subscribe();
    const put = backend.expectOne(`${environment.apiUrl}/plants/5`);
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual(plant);
    put.flush({});

    service.remove(5).subscribe();
    expect(backend.expectOne(`${environment.apiUrl}/plants/5`).request.method).toBe('DELETE');
    backend.verify();
  });
});

describe('PlantService.allRecentWaterings', () => {
  it('puts the histories of all plants together', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const backend = TestBed.inject(HttpTestingController);
    const history = (id: number) => `${environment.apiUrl}/plants/${id}/waterings?size=60&sort=wateredAt,desc`;
    let ids: number[] = [];

    TestBed.inject(PlantService).allRecentWaterings().subscribe((all) => (ids = all.map((w) => w.id)));
    backend.expectOne(`${environment.apiUrl}/plants?size=100`).flush({ content: [{ id: 1 }, { id: 2 }] });
    backend.expectOne(history(1)).flush({ content: [{ id: 10 }, { id: 11 }] });
    backend.expectOne(history(2)).flush({ content: [{ id: 20 }] });

    expect(ids).toEqual([10, 11, 20]);
    backend.verify();
  });
});
