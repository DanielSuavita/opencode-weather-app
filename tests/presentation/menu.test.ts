import { expect, test } from "bun:test";
import type { MenuOption } from "../../src/types/MenuOption.ts";
import { parseMenuOption, renderMenu } from "../../src/presentation/menu.ts";

test("renderMenu incluye las secciones y el contador de ciudades", () => {
  const output = renderMenu(3, "celsius");

  expect(output).toContain("WEATHER CLI");
  expect(output).toContain("1. Clima de ciudad default");
  expect(output).toContain("2. Clima de todas las ciudades (3)");
  expect(output).toContain("3. Buscar y agregar ciudad");
  expect(output).toContain("4. Eliminar ciudad");
  expect(output).toContain("5. Establecer ciudad default");
  expect(output).toContain("6. Pronóstico 7 días");
  expect(output).toContain("8. Ajustes (°C)");
  expect(output).toContain("9. Salir");
  expect(output).toContain("═".repeat(40));
});

test("renderMenu muestra la unidad fahrenheit", () => {
  const output = renderMenu(0, "fahrenheit");
  expect(output).toContain("2. Clima de todas las ciudades (0)");
  expect(output).toContain("8. Ajustes (°F)");
});

test.each<[string, MenuOption]>([
  ["1", "defaultWeather"],
  ["2", "allWeather"],
  ["3", "addCity"],
  ["4", "removeCity"],
  ["5", "setDefaultCity"],
  ["6", "forecast"],
  ["8", "settings"],
  ["9", "exit"],
])("parseMenuOption %s devuelve %s", (raw, expected) => {
  expect(parseMenuOption(raw)).toBe(expected);
});

test("parseMenuOption ignora espacios alrededor", () => {
  expect(parseMenuOption("  5  ")).toBe("setDefaultCity");
});

test.each(["", "   ", "7", "10", "abc", "1.0"])(
  "parseMenuOption %s devuelve null",
  (raw) => {
    expect(parseMenuOption(raw)).toBeNull();
  },
);
