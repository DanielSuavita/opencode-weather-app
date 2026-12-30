import { afterEach, beforeEach, expect, test } from "bun:test";
import { OpenMeteoError } from "../../src/api/http.ts";
import {
  getCurrentTemperature,
  getForecast,
} from "../../src/api/weather.ts";
import {
  getLastRequestUrl,
  installFetchMock,
  mockFetchError,
  mockJsonResponse,
  uninstallFetchMock,
} from "../helpers/fetchMock.ts";

const COORDINATES = { latitude: 45.41117, longitude: -75.69812 };

beforeEach(() => {
  installFetchMock();
});

afterEach(() => {
  uninstallFetchMock();
});

test("getCurrentTemperature devuelve la temperatura y usa la URL correcta", async () => {
  mockJsonResponse(200, { current: { temperature_2m: 22.5 } });

  const temperature = await getCurrentTemperature(COORDINATES);

  expect(temperature).toBe(22.5);

  const url = getLastRequestUrl();
  expect(url?.origin).toBe("https://api.open-meteo.com");
  expect(url?.pathname).toBe("/v1/forecast");
  expect(url?.searchParams.get("latitude")).toBe("45.41117");
  expect(url?.searchParams.get("longitude")).toBe("-75.69812");
  expect(url?.searchParams.get("current")).toBe("temperature_2m");
});

test("getCurrentTemperature rechaza respuestas inválidas", async () => {
  mockJsonResponse(200, {});
  await expect(getCurrentTemperature(COORDINATES)).rejects.toThrow(
    OpenMeteoError,
  );

  mockJsonResponse(200, { current: { temperature_2m: "caliente" } });
  await expect(getCurrentTemperature(COORDINATES)).rejects.toThrow(
    "no contiene una temperatura válida",
  );

  mockJsonResponse(200, { current: { temperature_2m: null } });
  await expect(getCurrentTemperature(COORDINATES)).rejects.toThrow(
    OpenMeteoError,
  );
});

test("getCurrentTemperature propaga errores de red", async () => {
  mockFetchError(new TypeError("sin conexión"));
  await expect(getCurrentTemperature(COORDINATES)).rejects.toThrow(
    "no se pudo conectar con OpenMeteo",
  );
});

test("getForecast devuelve los días del pronóstico", async () => {
  mockJsonResponse(200, {
    daily: {
      time: ["2026-12-30", "2026-12-31"],
      temperature_2m_max: [20, 22],
      temperature_2m_min: [10, 12],
      weathercode: [0, 95],
    },
  });

  const days = await getForecast(COORDINATES);

  expect(days).toEqual([
    {
      date: "2026-12-30",
      maxTemperature: 20,
      minTemperature: 10,
      weatherCode: 0,
    },
    {
      date: "2026-12-31",
      maxTemperature: 22,
      minTemperature: 12,
      weatherCode: 95,
    },
  ]);

  const url = getLastRequestUrl();
  expect(url?.searchParams.get("daily")).toBe(
    "weathercode,temperature_2m_max,temperature_2m_min",
  );
  expect(url?.searchParams.get("timezone")).toBe("auto");
  expect(url?.searchParams.get("forecast_days")).toBe("7");
});

test("getForecast usa la cantidad mínima de días entre los arreglos", async () => {
  mockJsonResponse(200, {
    daily: {
      time: ["2026-12-30", "2026-12-31", "2027-01-01"],
      temperature_2m_max: [20, 22],
      temperature_2m_min: [10],
      weathercode: [0, 95, 3],
    },
  });

  const days = await getForecast(COORDINATES);

  expect(days).toHaveLength(1);
  expect(days[0]?.date).toBe("2026-12-30");
});

test("getForecast rechaza respuestas inválidas", async () => {
  mockJsonResponse(200, {});
  await expect(getForecast(COORDINATES)).rejects.toThrow(
    "no contiene un pronóstico válido",
  );

  mockJsonResponse(200, {
    daily: {
      time: [],
      temperature_2m_max: [],
      temperature_2m_min: [],
      weathercode: [],
    },
  });
  await expect(getForecast(COORDINATES)).rejects.toThrow(OpenMeteoError);

  mockJsonResponse(200, {
    daily: {
      time: ["2026-12-30"],
      temperature_2m_max: [20],
      temperature_2m_min: [10],
      weathercode: ["no"],
    },
  });
  await expect(getForecast(COORDINATES)).rejects.toThrow(OpenMeteoError);

  mockJsonResponse(200, {
    daily: {
      time: "no es arreglo",
      temperature_2m_max: [],
      temperature_2m_min: [],
      weathercode: [],
    },
  });
  await expect(getForecast(COORDINATES)).rejects.toThrow(OpenMeteoError);
});
