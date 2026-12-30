import type { City } from "../types/City.ts";
import type { AppConfig } from "../types/Config.ts";
import { COORDINATE_EPSILON } from "../utils/constants.ts";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseCity(value: unknown): City | null {
  if (!isRecord(value)) {
    return null;
  }

  const { id, name, admin1, country, latitude, longitude } = value;

  if (typeof id !== "string" || id.trim().length === 0) {
    return null;
  }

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

  if (admin1 !== undefined && typeof admin1 !== "string") {
    return null;
  }

  if (country !== undefined && typeof country !== "string") {
    return null;
  }

  const city: City = { id, name, latitude, longitude };

  if (typeof admin1 === "string" && admin1.trim().length > 0) {
    city.admin1 = admin1;
  }

  if (typeof country === "string" && country.trim().length > 0) {
    city.country = country;
  }

  return city;
}

export function addCity(config: AppConfig, city: City): AppConfig {
  return {
    ...config,
    cities: [...config.cities, city],
    defaultCityId: config.defaultCityId ?? city.id,
  };
}

export function removeCity(config: AppConfig, cityId: string): AppConfig {
  const cities = config.cities.filter((city) => city.id !== cityId);
  const defaultCityId =
    config.defaultCityId === cityId
      ? (cities[0]?.id ?? null)
      : config.defaultCityId;

  return {
    ...config,
    cities,
    defaultCityId,
  };
}

export function setDefaultCity(config: AppConfig, cityId: string): AppConfig {
  if (!config.cities.some((city) => city.id === cityId)) {
    return config;
  }

  return {
    ...config,
    defaultCityId: cityId,
  };
}

export function findDuplicateCity(
  config: AppConfig,
  coordinates: Pick<City, "latitude" | "longitude">,
): City | undefined {
  return config.cities.find(
    (city) =>
      Math.abs(city.latitude - coordinates.latitude) < COORDINATE_EPSILON &&
      Math.abs(city.longitude - coordinates.longitude) < COORDINATE_EPSILON,
  );
}
