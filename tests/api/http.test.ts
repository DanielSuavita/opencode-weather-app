import { afterEach, beforeEach, expect, test } from "bun:test";
import { OpenMeteoError, isRecord, requestJson } from "../../src/api/http.ts";
import {
  installFetchMock,
  mockFetchError,
  mockJsonResponse,
  mockRawResponse,
  uninstallFetchMock,
} from "../helpers/fetchMock.ts";

const TEST_URL = new URL("https://api.open-meteo.com/v1/forecast");

beforeEach(() => {
  installFetchMock();
});

afterEach(() => {
  uninstallFetchMock();
});

test("isRecord identifica solo objetos planos", () => {
  expect(isRecord({})).toBe(true);
  expect(isRecord({ a: 1 })).toBe(true);
  expect(isRecord(null)).toBe(false);
  expect(isRecord([])).toBe(false);
  expect(isRecord("texto")).toBe(false);
  expect(isRecord(42)).toBe(false);
});

test("OpenMeteoError conserva nombre y mensaje", () => {
  const error = new OpenMeteoError("fallo de prueba");
  expect(error).toBeInstanceOf(Error);
  expect(error.name).toBe("OpenMeteoError");
  expect(error.message).toBe("fallo de prueba");
});

test("requestJson devuelve el JSON de una respuesta exitosa", async () => {
  mockJsonResponse(200, { ok: true, value: 42 });
  const data = await requestJson(TEST_URL);
  expect(data).toEqual({ ok: true, value: 42 });
});

test("requestJson lanza OpenMeteoError si la respuesta HTTP no es OK", async () => {
  mockJsonResponse(503, {});
  await expect(requestJson(TEST_URL)).rejects.toThrow(OpenMeteoError);
  await expect(requestJson(TEST_URL)).rejects.toThrow("HTTP 503");
});

test("requestJson informa error de conexión si fetch falla", async () => {
  mockFetchError(new TypeError("failed to fetch"));
  await expect(requestJson(TEST_URL)).rejects.toThrow(
    "no se pudo conectar con OpenMeteo",
  );
});

test("requestJson informa timeout cuando fetch lanza TimeoutError", async () => {
  const timeout = new Error("timeout");
  timeout.name = "TimeoutError";
  mockFetchError(timeout);
  await expect(requestJson(TEST_URL)).rejects.toThrow("tardó demasiado");
});

test("requestJson informa timeout cuando fetch lanza AbortError", async () => {
  const abort = new Error("abortado");
  abort.name = "AbortError";
  mockFetchError(abort);
  await expect(requestJson(TEST_URL)).rejects.toThrow("tardó demasiado");
});

test("requestJson lanza error si el cuerpo no es JSON válido", async () => {
  mockRawResponse(200, "esto no es json");
  await expect(requestJson(TEST_URL)).rejects.toThrow(
    "la respuesta de OpenMeteo no es válida",
  );
});
