import type { City } from "./City.ts";

export type TemperatureUnit = "celsius" | "fahrenheit";

export interface AppConfig {
  version: 1;
  unit: TemperatureUnit;
  defaultCityId: string | null;
  cities: City[];
}

export interface LoadedConfig {
  config: AppConfig;
  warning?: string;
}
