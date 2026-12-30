const GEOCODING_ENDPOINT = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_ENDPOINT = "https://api.open-meteo.com/v1/forecast";
const REQUEST_TIMEOUT_MS = 10_000;
const MAX_GEOCODING_RESULTS = 5;

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface GeocodingCandidate extends Coordinates {
  name: string;
  admin1?: string;
  country?: string;
}

export class OpenMeteoError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "OpenMeteoError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTimeoutOrAbort(error: unknown): boolean {
  return (
    isRecord(error) &&
    (error.name === "TimeoutError" || error.name === "AbortError")
  );
}

async function requestJson(url: URL): Promise<unknown> {
  let response: Response;

  try {
    response = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "weather-cli/1.0",
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    if (isTimeoutOrAbort(error)) {
      throw new OpenMeteoError(
        "la solicitud tardó demasiado; inténtalo de nuevo",
        { cause: error },
      );
    }

    throw new OpenMeteoError(
      "no se pudo conectar con OpenMeteo; revisa tu conexión a internet",
      { cause: error },
    );
  }

  if (!response.ok) {
    throw new OpenMeteoError(
      `OpenMeteo respondió con un error (HTTP ${response.status})`,
    );
  }

  try {
    return await response.json();
  } catch (error) {
    if (isTimeoutOrAbort(error)) {
      throw new OpenMeteoError(
        "la solicitud tardó demasiado; inténtalo de nuevo",
        { cause: error },
      );
    }

    throw new OpenMeteoError("la respuesta de OpenMeteo no es válida", {
      cause: error,
    });
  }
}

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

export interface ForecastDay {
  date: string;
  maxTemperature: number;
  minTemperature: number;
  weatherCode: number;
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
  url.searchParams.set("forecast_days", "7");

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
