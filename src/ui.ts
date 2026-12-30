import type { ForecastDay } from "./api.ts";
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
      "  6. Pronóstico 7 días",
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

function describeWeatherCode(code: number): string {
  if (code === 0) {
    return "Despejado";
  }
  if (code === 1) {
    return "Mayormente despejado";
  }
  if (code === 2) {
    return "Parcialmente nublado";
  }
  if (code === 3) {
    return "Nublado";
  }
  if (code === 45 || code === 48) {
    return "Niebla";
  }
  if (code >= 51 && code <= 57) {
    return "Llovizna";
  }
  if (code >= 61 && code <= 67) {
    return "Lluvia";
  }
  if (code >= 71 && code <= 77) {
    return "Nieve";
  }
  if (code >= 80 && code <= 82) {
    return "Chubascos";
  }
  if (code >= 85 && code <= 86) {
    return "Chubascos de nieve";
  }
  if (code === 95) {
    return "Tormenta";
  }
  if (code === 96 || code === 99) {
    return "Tormenta con granizo";
  }

  return "Desconocido";
}

function formatForecastDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);

  if (!year || !month || !day) {
    return isoDate;
  }

  const date = new Date(Date.UTC(year, month - 1, day));

  return new Intl.DateTimeFormat("es-ES", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    timeZone: "UTC",
  }).format(date);
}

export function renderForecast(
  days: readonly ForecastDay[],
  unit: TemperatureUnit,
): string {
  const lines = ["  Pronóstico 7 días:"];

  for (const day of days) {
    const label = formatForecastDate(day.date);
    const max = formatTemperature(day.maxTemperature, unit);
    const min = formatTemperature(day.minTemperature, unit);
    lines.push(
      `  ${label}: ${describeWeatherCode(day.weatherCode)} · máx ${max} · mín ${min}`,
    );
  }

  return lines.join("\n");
}

export function describeError(error: unknown): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message.trim();
  }

  return "ocurrió un error inesperado";
}
