import { Injectable, inject } from '@angular/core';
import { HttpClient, httpResource } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Page, Plant } from './plant';

@Injectable({ providedIn: 'root' })
export class PlantService {
  private readonly http = inject(HttpClient);
  private readonly plantsUrl = `${environment.apiUrl}/plants`;

  // Loads all plants as a signal-based resource. The resource tracks
  // isLoading(), error() and value() for us, which the screens use for their
  // loading, error and empty states. Must be called from a component's
  // constructor or field initialiser (an injection context).
  // size=100: the API pages results (20 by default); a household has far fewer.
  plants() {
    return httpResource<Page<Plant>>(() => `${this.plantsUrl}?size=100`);
  }

  // Logs a watering. httpResource is for loading data, so changes go through
  // HttpClient. The API answers 409 if the plant was watered in the last 24 hours.
  // The time is left out, so the server records "now".
  water(plantId: number, wateredBy: string): Observable<unknown> {
    return this.http.post(`${this.plantsUrl}/${plantId}/waterings`, { wateredBy });
  }
}
