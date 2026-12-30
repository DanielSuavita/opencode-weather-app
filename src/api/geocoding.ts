import type { GeocodingCandidate } from "../types/Geocoding.ts";
import {
  GEOCODING_ENDPOINT,
  MAX_GEOCODING_RESULTS,
} from "../utils/constants.ts";
import { OpenMeteoError, isRecord, requestJson } from "./http.ts";

function parseCandidate(value: unknown): GeocodingCandidate | null {
  if (!isRecord(value)) {
    return null;
  }

  const { name, admin1, country, latitude, longitude } = value;

  if (typeof name !== "string" || name.trim().length === 0) {
    return null;
  }

  if (
    typeof latitude !== "number" ||
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90
  ) {
    return null;
  }

  if (
    typeof longitude !== "number" ||
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null;
  }

  const candidate: GeocodingCandidate = { name, latitude, longitude };

  if (typeof admin1 === "string" && admin1.trim().length > 0) {
    candidate.admin1 = admin1;
  }

  if (typeof country === "string" && country.trim().length > 0) {
    candidate.country = country;
  }

  return candidate;
}

export async function searchCities(
  query: string,
): Promise<GeocodingCandidate[]> {
  const url = new URL(GEOCODING_ENDPOINT);
  url.searchParams.set("name", query);
  url.searchParams.set("count", String(MAX_GEOCODING_RESULTS));
  url.searchParams.set("language", "es");
  url.searchParams.set("format", "json");

  const data = await requestJson(url);

  if (!isRecord(data)) {
    throw new OpenMeteoError("la respuesta de OpenMeteo no es válida");
  }

  if (data.results === undefined || data.results === null) {
    return [];
  }

  if (!Array.isArray(data.results)) {
    throw new OpenMeteoError("la respuesta de OpenMeteo no es válida");
  }

  const candidates: GeocodingCandidate[] = [];

  for (const result of data.results) {
    const candidate = parseCandidate(result);

    if (candidate) {
      candidates.push(candidate);
    }

    if (candidates.length === MAX_GEOCODING_RESULTS) {
      break;
    }
  }

  return candidates;
}
