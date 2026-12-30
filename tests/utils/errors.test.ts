import { expect, test } from "bun:test";
import { describeError } from "../../src/utils/errors.ts";

test("describeError devuelve el mensaje del error", () => {
  expect(describeError(new Error("falló la conexión"))).toBe(
    "falló la conexión",
  );
});

test("describeError recorta espacios del mensaje", () => {
  expect(describeError(new Error("  con espacios  "))).toBe("con espacios");
});

test("describeError usa un texto genérico si el mensaje está vacío", () => {
  expect(describeError(new Error(""))).toBe("ocurrió un error inesperado");
  expect(describeError(new Error("   "))).toBe("ocurrió un error inesperado");
});

test("describeError usa un texto genérico para valores que no son Error", () => {
  expect(describeError(null)).toBe("ocurrió un error inesperado");
  expect(describeError(undefined)).toBe("ocurrió un error inesperado");
  expect(describeError("no es un error")).toBe("ocurrió un error inesperado");
  expect(describeError(42)).toBe("ocurrió un error inesperado");
  expect(describeError({ message: "parece error" })).toBe(
    "ocurrió un error inesperado",
  );
});
