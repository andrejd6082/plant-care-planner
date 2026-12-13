import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PlantService } from './plant.service';
import { environment } from '../../environments/environment';

describe('PlantService.water', () => {
  it('posts who watered to the plant\'s waterings', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const backend = TestBed.inject(HttpTestingController);

    TestBed.inject(PlantService).water(3, 'Mom').subscribe();

    const req = backend.expectOne(`${environment.apiUrl}/plants/3/waterings`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ wateredBy: 'Mom' });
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
