import type { Coordinates } from "./Weather.ts";

export interface GeocodingCandidate extends Coordinates {
  name: string;
  admin1?: string;
  country?: string;
}
