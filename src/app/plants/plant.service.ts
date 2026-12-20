import { Injectable, inject } from '@angular/core';
import { HttpClient, httpResource } from '@angular/common/http';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Fertilisation, NewPlant, NewWatering, Page, Plant, PlantFilter, Summary, Watering } from './plant';

@Injectable({ providedIn: 'root' })
export class PlantService {
  private readonly http = inject(HttpClient);
  private readonly plantsUrl = `${environment.apiUrl}/plants`;
  private readonly reportsUrl = `${environment.apiUrl}/reports`;

  // Loads all plants as a signal-based resource. The resource tracks
  // isLoading(), error() and value() for us, which the screens use for their
  // loading, error and empty states. Must be called from a component's
  // constructor or field initialiser (an injection context).
  // size=100: the API pages results (20 by default); a household has far fewer.
  //
  // With a filter, the API returns only plants in that room and/or of that
  // species. If the filter signal gives undefined, no request is made
  // (httpResource skips a request when its URL function returns undefined).
  plants(filter?: () => PlantFilter | undefined) {
    return httpResource<Page<Plant>>(() => {
      const params: Record<string, string | number> = { size: 100 };
      if (filter) {
        const current = filter();
        if (!current) return undefined;
        if (current.room) params['room'] = current.room;
        if (current.species) params['species'] = current.species;
      }
      return { url: this.plantsUrl, params };
    });
  }

  // Only the plants that need water, decided by the API's report
  // (never watered, or the last watering is older than the plant's interval).
  needsWatering() {
    return httpResource<Page<Plant>>(() => `${this.reportsUrl}/needs-watering?size=100`);
  }

  // Household counts: plants, and waterings in the last 7 days.
  summary() {
    return httpResource<Summary>(() => `${this.reportsUrl}/summary`);
  }

  // One plant. Takes the id as a signal, so when the id changes (another
  // plant is opened) the resource loads the new plant by itself.
  plant(id: () => number) {
    return httpResource<Plant>(() => `${this.plantsUrl}/${id()}`);
  }

  // A plant's watering history, newest first (sorted by the API).
  waterings(id: () => number) {
    return httpResource<Page<Watering>>(
      () => `${this.plantsUrl}/${id()}/waterings?size=50&sort=wateredAt,desc`,
    );
  }

  // A plant's fertilising history, newest first.
  fertilisations(id: () => number) {
    return httpResource<Page<Fertilisation>>(
      () => `${this.plantsUrl}/${id()}/fertilisations?size=50&sort=fertilisedAt,desc`,
    );
  }

  // Logs a watering. httpResource is for loading data, so changes go through
  // HttpClient. The API answers 409 if there is another watering within 24 hours
  // of wateredAt. Screens don't call this themselves: they use WateringSync,
  // which also works when the API can't be reached.
  water(plantId: number, watering: NewWatering): Observable<unknown> {
    return this.http.post(`${this.plantsUrl}/${plantId}/waterings`, watering);
  }

  // The newest waterings of a plant, loaded once. 60 covers the 8 weeks of the
  // chart, because the API allows one watering per 24 hours.
  recentWaterings(plantId: number): Observable<Page<Watering>> {
    return this.http.get<Page<Watering>>(
      `${this.plantsUrl}/${plantId}/waterings?size=60&sort=wateredAt,desc`,
    );
  }

  // The newest waterings of all plants together. The API only has them per
  // plant, so this loads the plants first and then each history in parallel.
  allRecentWaterings(): Observable<Watering[]> {
    return this.http.get<Page<Plant>>(this.plantsUrl, { params: { size: 100 } }).pipe(
      switchMap(({ content: plants }) =>
        // forkJoin never answers for an empty list, so that case is separate.
        plants.length ? forkJoin(plants.map((plant) => this.recentWaterings(plant.id))) : of([]),
      ),
      map((histories) => histories.flatMap((history) => history.content)),
    );
  }

  // Logs a fertilising. The API needs the product used; the time is left
  // out, so the server records "now".
  fertilise(plantId: number, productUsed: string): Observable<unknown> {
    return this.http.post(`${this.plantsUrl}/${plantId}/fertilisations`, { productUsed });
  }

  // One plant, loaded once (for the edit form, which copies it into its fields).
  get(id: number): Observable<Plant> {
    return this.http.get<Plant>(`${this.plantsUrl}/${id}`);
  }

  // Saves changed details of a plant. PUT replaces all four fields, so the
  // form always sends all of them. Watering history is not touched.
  update(id: number, plant: NewPlant): Observable<Plant> {
    return this.http.put<Plant>(`${this.plantsUrl}/${id}`, plant);
  }

  // Removes a plant. The API soft-deletes it: it disappears from the app,
  // but its row and history stay in the database.
  remove(id: number): Observable<unknown> {
    return this.http.delete(`${this.plantsUrl}/${id}`);
  }

  // Moves a plant to another room. The API takes the room as a query
  // parameter (PATCH /plants/{id}/room?room=...) and returns the plant.
  moveRoom(plantId: number, room: string): Observable<Plant> {
    return this.http.patch<Plant>(`${this.plantsUrl}/${plantId}/room`, null, { params: { room } });
  }

  // Creates a plant. The API answers 201 with the saved plant (including its
  // new id), or 400 if a field is missing or the days are outside 1–365.
  add(plant: NewPlant): Observable<Plant> {
    return this.http.post<Plant>(this.plantsUrl, plant);
  }
}
