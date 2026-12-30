import type { City, PlaceLabel } from "../types/City.ts";
import type { TemperatureUnit } from "../types/Config.ts";
import type { ForecastDay } from "../types/Weather.ts";
import { yellow } from "./colors.ts";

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

export function formatCityLabel(place: PlaceLabel | City): string {
  const parts = [place.name];

  if (place.admin1) {
    parts.push(place.admin1);
  }

  if (place.country) {
    parts.push(place.country);
  }

  return parts.join(", ");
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
