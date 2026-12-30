import { afterAll, beforeAll, expect, test } from "bun:test";
import type { PlaceLabel } from "../../src/types/City.ts";
import type { ForecastDay } from "../../src/types/Weather.ts";
import {
  formatCityLabel,
  formatTemperature,
  renderForecast,
  unitSymbol,
} from "../../src/utils/format.ts";

let originalNoColor: string | undefined;

beforeAll(() => {
  originalNoColor = process.env.NO_COLOR;
  process.env.NO_COLOR = "1";
});

afterAll(() => {
  if (originalNoColor === undefined) {
    delete process.env.NO_COLOR;
  } else {
    process.env.NO_COLOR = originalNoColor;
  }
});

test("unitSymbol devuelve el símbolo correcto", () => {
  expect(unitSymbol("celsius")).toBe("°C");
  expect(unitSymbol("fahrenheit")).toBe("°F");
});

test("formatTemperature formatea celsius con un decimal", () => {
  expect(formatTemperature(0, "celsius")).toBe("0.0 °C");
  expect(formatTemperature(25.5, "celsius")).toBe("25.5 °C");
  expect(formatTemperature(-4.25, "celsius")).toBe("-4.3 °C");
});

test("formatTemperature convierte celsius a fahrenheit", () => {
  expect(formatTemperature(0, "fahrenheit")).toBe("32.0 °F");
  expect(formatTemperature(100, "fahrenheit")).toBe("212.0 °F");
});

test("formatTemperature evita el negativo cero", () => {
  expect(formatTemperature(-0, "celsius")).toBe("0.0 °C");
});

test("formatCityLabel une nombre, admin1 y country", () => {
  const full: PlaceLabel = {
    name: "Ottawa",
    admin1: "Ontario",
    country: "Canadá",
  };

  expect(formatCityLabel({ name: "Ottawa" })).toBe("Ottawa");
  expect(formatCityLabel({ name: "Ottawa", admin1: "Ontario" })).toBe(
    "Ottawa, Ontario",
  );
  expect(formatCityLabel(full)).toBe("Ottawa, Ontario, Canadá");
});

test("renderForecast incluye encabezado, días y temperaturas", () => {
  const days: ForecastDay[] = [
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
  ];

  const output = renderForecast(days, "celsius");

  expect(output).toContain("Pronóstico 7 días:");
  expect(output).toContain("mié, 30/12");
  expect(output).toContain("Despejado");
  expect(output).toContain("máx 20.0 °C");
  expect(output).toContain("mín 10.0 °C");
  expect(output).toContain("Tormenta");
});

test("renderForecast deja la fecha tal cual si no es ISO válida", () => {
  const output = renderForecast(
    [
      {
        date: "no-es-fecha",
        maxTemperature: 10,
        minTemperature: 5,
        weatherCode: 1,
      },
    ],
    "celsius",
  );

  expect(output).toContain("no-es-fecha");
});

test("renderForecast convierte las temperaturas a la unidad pedida", () => {
  const days: ForecastDay[] = [
    {
      date: "2026-12-30",
      maxTemperature: 0,
      minTemperature: -10,
      weatherCode: 3,
    },
  ];

  const output = renderForecast(days, "fahrenheit");

  expect(output).toContain("máx 32.0 °F");
  expect(output).toContain("mín 14.0 °F");
  expect(output).toContain("Nublado");
});
