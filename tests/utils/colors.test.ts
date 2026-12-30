import { expect, test } from "bun:test";
import {
  green,
  paint,
  red,
  supportsColor,
  yellow,
} from "../../src/utils/colors.ts";

function withEnv(
  vars: Record<string, string | undefined>,
  fn: () => void,
): void {
  const previous: Record<string, string | undefined> = {};

  for (const key of Object.keys(vars)) {
    previous[key] = process.env[key];
    const value = vars[key];

    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }

  try {
    fn();
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

test("supportsColor es false con NO_COLOR", () => {
  withEnv({ NO_COLOR: "1", FORCE_COLOR: undefined }, () => {
    expect(supportsColor()).toBe(false);
  });
});

test("supportsColor es false con TERM=dumb", () => {
  withEnv(
    { NO_COLOR: undefined, FORCE_COLOR: undefined, TERM: "dumb" },
    () => {
      expect(supportsColor()).toBe(false);
    },
  );
});

test("supportsColor es true con FORCE_COLOR=1", () => {
  withEnv({ NO_COLOR: undefined, FORCE_COLOR: "1" }, () => {
    expect(supportsColor()).toBe(true);
  });
});

test("supportsColor es false con FORCE_COLOR=0", () => {
  withEnv({ NO_COLOR: undefined, FORCE_COLOR: "0" }, () => {
    expect(supportsColor()).toBe(false);
  });
});

test("paint no agrega códigos ANSI si el color está desactivado", () => {
  withEnv({ NO_COLOR: "1", FORCE_COLOR: undefined }, () => {
    expect(paint("hola", "red")).toBe("hola");
  });
});

test("paint agrega códigos ANSI si el color está forzado", () => {
  withEnv({ NO_COLOR: undefined, FORCE_COLOR: "1" }, () => {
    expect(paint("hola", "red")).toBe("\x1b[31mhola\x1b[39m");
    expect(paint("hola", "cyan")).toBe("\x1b[36mhola\x1b[39m");
  });
});

test("los helpers de color usan el código ANSI correcto", () => {
  withEnv({ NO_COLOR: undefined, FORCE_COLOR: "1" }, () => {
    expect(red("x")).toBe("\x1b[31mx\x1b[39m");
    expect(green("x")).toBe("\x1b[32mx\x1b[39m");
    expect(yellow("x")).toBe("\x1b[33mx\x1b[39m");
  });
});
