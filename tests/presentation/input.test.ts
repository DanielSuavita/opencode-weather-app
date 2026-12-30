import { expect, test } from "bun:test";
import {
  chooseFromList,
  parseNumberedChoice,
} from "../../src/presentation/input.ts";
import type { Prompt } from "../../src/presentation/input.ts";

function createFakePrompt(answers: string[]): Prompt {
  const queue = [...answers];

  return {
    ask: async (): Promise<string | null> => queue.shift() ?? null,
    isClosed: (): boolean => false,
    close: (): void => {},
  };
}

function silenceConsoleLog<T>(fn: () => Promise<T>): Promise<T> {
  const originalLog = console.log;
  console.log = () => {};

  return fn().finally(() => {
    console.log = originalLog;
  });
}

test.each<[string, number, number]>([
  ["0", 5, 0],
  ["1", 5, 1],
  ["5", 5, 5],
  [" 2 ", 5, 2],
])("parseNumberedChoice %s con máximo %s devuelve %s", (raw, max, expected) => {
  expect(parseNumberedChoice(raw, max)).toBe(expected);
});

test.each(["", "   ", "abc", "-1", "6", "5.5", "1e2"])(
  "parseNumberedChoice %s devuelve null",
  (raw) => {
    expect(parseNumberedChoice(raw, 5)).toBeNull();
  },
);

test("chooseFromList devuelve el índice seleccionado en base 0", async () => {
  const prompt = createFakePrompt(["2"]);

  const selected = await silenceConsoleLog(() =>
    chooseFromList(prompt, 5, "Elige: ", "Cancelado."),
  );

  expect(selected).toBe(1);
});

test("chooseFromList devuelve null cuando el usuario elige 0", async () => {
  const prompt = createFakePrompt(["0"]);

  const selected = await silenceConsoleLog(() =>
    chooseFromList(prompt, 5, "Elige: ", "Cancelado."),
  );

  expect(selected).toBeNull();
});

test("chooseFromList reintenta tras una entrada inválida", async () => {
  const prompt = createFakePrompt(["abc", "9", "3"]);

  const selected = await silenceConsoleLog(() =>
    chooseFromList(prompt, 5, "Elige: ", "Cancelado."),
  );

  expect(selected).toBe(2);
});

test("chooseFromList devuelve null si el prompt se cierra", async () => {
  const prompt = createFakePrompt([]);

  const selected = await silenceConsoleLog(() =>
    chooseFromList(prompt, 5, "Elige: ", "Cancelado."),
  );

  expect(selected).toBeNull();
});
