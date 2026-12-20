// A plant as the API returns it (PlantResponse in the backend).
// Times are UTC strings without a zone, e.g. "2026-11-27T12:53:57";
// turn them into dates with parseApiTime.
export interface Plant {
  id: number;
  name: string;
  species: string;
  room: string;
  recommendedDaysBetweenWater: number;
  lastWateredAt: string | null;
  lastWateredBy: string | null;
  lastFertilisedAt: string | null;
  createdAt: string;
  needsWatering: boolean;
}

// One entry in a plant's watering history (WateringEvent in the backend).
export interface Watering {
  id: number;
  wateredAt: string;
  wateredBy: string | null;
  notes: string | null;
}

// What the app sends to log a watering (WateringRequest in the backend).
export interface NewWatering {
  wateredBy: string;
  wateredAt: string; // ISO time in UTC
  notes?: string;
}

// One entry in a plant's fertilising history (FertilisationEvent in the backend).
export interface Fertilisation {
  id: number;
  fertilisedAt: string;
  productUsed: string;
}

// Filters for GET /plants. The API matches them exactly.
export interface PlantFilter {
  room?: string;
  species?: string;
}

// GET /reports/summary: counts for the whole household.
export interface Summary {
  totalActivePlants: number;
  wateringEventsLast7Days: number;
}

// The parts of a Spring Data page that the app uses.
export interface Page<T> {
  content: T[];
  totalElements: number;
}

// What the API needs to create a plant (PlantRequest in the backend).
// The server fills in the id, createdAt and the watering fields.
export type NewPlant = Pick<Plant, 'name' | 'species' | 'room' | 'recommendedDaysBetweenWater'>;
