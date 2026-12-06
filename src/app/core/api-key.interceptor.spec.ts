import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { apiKeyInterceptor } from './api-key.interceptor';
import { environment } from '../../environments/environment';

describe('apiKeyInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiKeyInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('adds the key to requests for our API', () => {
    http.get(`${environment.apiUrl}/plants`).subscribe();
    const req = backend.expectOne(`${environment.apiUrl}/plants`);
    expect(req.request.headers.get('X-API-Key')).toBe(environment.apiKey);
    req.flush({});
  });

  it('does not send the key to other sites', () => {
    http.get('https://example.com/data').subscribe();
    const req = backend.expectOne('https://example.com/data');
    expect(req.request.headers.has('X-API-Key')).toBe(false);
    req.flush({});
  });
});
