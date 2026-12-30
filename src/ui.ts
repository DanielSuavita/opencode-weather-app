import { cyan, yellow } from "./colors.ts";
import type { City, TemperatureUnit } from "./config.ts";

const MENU_WIDTH = 40;
const MENU_LINE = "═".repeat(MENU_WIDTH);

export interface PlaceLabel {
  name: string;
  admin1?: string | undefined;
  country?: string | undefined;
}

export function unitSymbol(unit: TemperatureUnit): string {
  return unit === "fahrenheit" ? "°F" : "°C";
}

export function formatTemperature(
  celsius: number,
  unit: TemperatureUnit,
): string {
  const converted =
    unit === "fahrenheit" ? (celsius * 9) / 5 + 32 : celsius;
  const value = Object.is(converted, -0) ? 0 : converted;

  return yellow(`${value.toFixed(1)} ${unitSymbol(unit)}`);
}

export function formatCityLabel(place: PlaceLabel): string {
  const parts = [place.name];

  if (place.admin1) {
    parts.push(place.admin1);
  }

  if (place.country) {
    parts.push(place.country);
  }

  return parts.join(", ");
}

export function renderMenu(
  cityCount: number,
  unit: TemperatureUnit,
): string {
  return cyan(
    [
      MENU_LINE,
      "         WEATHER CLI",
      MENU_LINE,
      "  1. Clima de ciudad default",
      `  2. Clima de todas las ciudades (${cityCount})`,
      "  3. Buscar y agregar ciudad",
      "  4. Eliminar ciudad",
      "  5. Establecer ciudad default",
      `  8. Ajustes (${unitSymbol(unit)})`,
      "  9. Salir",
      MENU_LINE,
    ].join("\n"),
  );
}

export function renderCityList(
  cities: readonly City[],
  defaultCityId: string | null,
): string {
  return cities
    .map((city, index) => {
      const marker = city.id === defaultCityId ? " (default)" : "";
      return `  ${index + 1}. ${formatCityLabel(city)}${marker}`;
    })
    .join("\n");
}

export function renderCandidateList(places: readonly PlaceLabel[]): string {
  return places
    .map((place, index) => `  ${index + 1}. ${formatCityLabel(place)}`)
    .join("\n");
}

export function describeError(error: unknown): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message.trim();
  }

  return "ocurrió un error inesperado";
}
