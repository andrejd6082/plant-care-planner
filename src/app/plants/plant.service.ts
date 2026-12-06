import { Injectable } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { Page, Plant } from './plant';

@Injectable({ providedIn: 'root' })
export class PlantService {
  private readonly plantsUrl = `${environment.apiUrl}/plants`;

  // Loads all plants as a signal-based resource. The resource tracks
  // isLoading(), error() and value() for us, which the screens use for their
  // loading, error and empty states. Must be called from a component's
  // constructor or field initialiser (an injection context).
  // size=100: the API pages results (20 by default); a household has far fewer.
  plants() {
    return httpResource<Page<Plant>>(() => `${this.plantsUrl}?size=100`);
  }
}
