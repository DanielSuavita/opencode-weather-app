import { afterEach, beforeEach, expect, test } from "bun:test";
import { searchCities } from "../../src/api/geocoding.ts";
import { OpenMeteoError } from "../../src/api/http.ts";
import {
  getLastRequestUrl,
  installFetchMock,
  mockFetchError,
  mockJsonResponse,
  uninstallFetchMock,
} from "../helpers/fetchMock.ts";

beforeEach(() => {
  installFetchMock();
});

afterEach(() => {
  uninstallFetchMock();
});

test("searchCities arma la URL de geocodificación correcta", async () => {
  mockJsonResponse(200, { results: [] });

  await searchCities("Ottawa");

  const url = getLastRequestUrl();
  expect(url?.origin).toBe("https://geocoding-api.open-meteo.com");
  expect(url?.pathname).toBe("/v1/search");
  expect(url?.searchParams.get("name")).toBe("Ottawa");
  expect(url?.searchParams.get("count")).toBe("5");
  expect(url?.searchParams.get("language")).toBe("es");
  expect(url?.searchParams.get("format")).toBe("json");
});

test("searchCities mapea candidatos válidos y descarta inválidos", async () => {
  mockJsonResponse(200, {
    results: [
      {
        name: "Ottawa",
        admin1: "Ontario",
        country: "Canadá",
        latitude: 45.41117,
        longitude: -75.69812,
      },
      { name: "Sin coordenadas", latitude: "45", longitude: 0 },
      { name: "", latitude: 10, longitude: 10 },
      { name: "Latitud fuera de rango", latitude: 200, longitude: 10 },
      { name: "Longitud fuera de rango", latitude: 10, longitude: -400 },
      "no es un objeto",
    ],
  });

  const candidates = await searchCities("Ottawa");

  expect(candidates).toEqual([
    {
      name: "Ottawa",
      admin1: "Ontario",
      country: "Canadá",
      latitude: 45.41117,
      longitude: -75.69812,
    },
  ]);
});

test("searchCities omite admin1 y country si vienen vacíos", async () => {
  mockJsonResponse(200, {
    results: [
      {
        name: "Madrid",
        admin1: "  ",
        country: "",
        latitude: 40.4168,
        longitude: -3.7038,
      },
    ],
  });

  const candidates = await searchCities("Madrid");
  expect(candidates).toEqual([
    { name: "Madrid", latitude: 40.4168, longitude: -3.7038 },
  ]);
});

test("searchCities devuelve lista vacía si no hay resultados", async () => {
  mockJsonResponse(200, { results: null });
  expect(await searchCities("X")).toEqual([]);

  mockJsonResponse(200, {});
  expect(await searchCities("X")).toEqual([]);
});

test("searchCities lanza error si results no es un arreglo", async () => {
  mockJsonResponse(200, { results: "nada" });
  await expect(searchCities("X")).rejects.toThrow(OpenMeteoError);
});

test("searchCities lanza error si la respuesta no es un objeto", async () => {
  mockJsonResponse(200, [1, 2, 3]);
  await expect(searchCities("X")).rejects.toThrow(
    "la respuesta de OpenMeteo no es válida",
  );
});

test("searchCities limita los resultados a MAX_GEOCODING_RESULTS", async () => {
  const results = Array.from({ length: 8 }, (_, index) => ({
    name: `Ciudad ${index}`,
    latitude: index,
    longitude: index,
  }));
  mockJsonResponse(200, { results });

  const candidates = await searchCities("Ciudad");
  expect(candidates).toHaveLength(5);
});

test("searchCities propaga el error de red como OpenMeteoError", async () => {
  mockFetchError(new TypeError("sin conexión"));
  await expect(searchCities("Ottawa")).rejects.toThrow(OpenMeteoError);
  await expect(searchCities("Ottawa")).rejects.toThrow(
    "no se pudo conectar con OpenMeteo",
  );
});
