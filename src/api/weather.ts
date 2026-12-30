import type { Coordinates, ForecastDay } from "../types/Weather.ts";
import { FORECAST_DAYS, FORECAST_ENDPOINT } from "../utils/constants.ts";
import { OpenMeteoError, isRecord, requestJson } from "./http.ts";

export async function getCurrentTemperature(
  coordinates: Coordinates,
): Promise<number> {
  const url = new URL(FORECAST_ENDPOINT);
  url.searchParams.set("latitude", String(coordinates.latitude));
  url.searchParams.set("longitude", String(coordinates.longitude));
  url.searchParams.set("current", "temperature_2m");

  const data = await requestJson(url);

  if (
    !isRecord(data) ||
    !isRecord(data.current) ||
    typeof data.current.temperature_2m !== "number" ||
    !Number.isFinite(data.current.temperature_2m)
  ) {
    throw new OpenMeteoError(
      "la respuesta de OpenMeteo no contiene una temperatura válida",
    );
  }

  return data.current.temperature_2m;
}

export async function getForecast(
  coordinates: Coordinates,
): Promise<ForecastDay[]> {
  const url = new URL(FORECAST_ENDPOINT);
  url.searchParams.set("latitude", String(coordinates.latitude));
  url.searchParams.set("longitude", String(coordinates.longitude));
  url.searchParams.set(
    "daily",
    "weathercode,temperature_2m_max,temperature_2m_min",
  );
  url.searchParams.set("timezone", "auto");
  url.searchParams.set("forecast_days", String(FORECAST_DAYS));

  const data = await requestJson(url);

  if (!isRecord(data) || !isRecord(data.daily)) {
    throw new OpenMeteoError(
      "la respuesta de OpenMeteo no contiene un pronóstico válido",
    );
  }

  const { time, temperature_2m_max, temperature_2m_min, weathercode } =
    data.daily;

  if (
    !Array.isArray(time) ||
    !Array.isArray(temperature_2m_max) ||
    !Array.isArray(temperature_2m_min) ||
    !Array.isArray(weathercode)
  ) {
    throw new OpenMeteoError(
      "la respuesta de OpenMeteo no contiene un pronóstico válido",
    );
  }

  const dayCount = Math.min(
    time.length,
    temperature_2m_max.length,
    temperature_2m_min.length,
    weathercode.length,
  );

  if (dayCount === 0) {
    throw new OpenMeteoError(
      "la respuesta de OpenMeteo no contiene un pronóstico válido",
    );
  }

  const days: ForecastDay[] = [];

  for (let index = 0; index < dayCount; index += 1) {
    const date = time[index];
    const maxTemperature = temperature_2m_max[index];
    const minTemperature = temperature_2m_min[index];
    const code = weathercode[index];

    if (
      typeof date !== "string" ||
      typeof maxTemperature !== "number" ||
      !Number.isFinite(maxTemperature) ||
      typeof minTemperature !== "number" ||
      !Number.isFinite(minTemperature) ||
      typeof code !== "number" ||
      !Number.isFinite(code)
    ) {
      throw new OpenMeteoError(
        "la respuesta de OpenMeteo no contiene un pronóstico válido",
      );
    }

    days.push({
      date,
      maxTemperature,
      minTemperature,
      weatherCode: code,
    });
  }

  return days;
}
