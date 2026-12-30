import {
  afterAll,
  beforeAll,
  expect,
  test,
} from "bun:test";
import { readFile } from "node:fs/promises";
import { setDefaultCityFlow } from "../../src/actions/setDefaultCity.ts";
import { createEmptyConfig } from "../../src/storage/settingsStorage.ts";
import type { AppConfig } from "../../src/types/Config.ts";
import { captureLogs, createFakePrompt } from "../helpers/fakePrompt.ts";
import { setupTempConfig } from "../helpers/tempConfig.ts";
import type { TempConfigEnv } from "../helpers/tempConfig.ts";

let tempConfig: TempConfigEnv;

beforeAll(async () => {
  tempConfig = await setupTempConfig();
});

afterAll(async () => {
  await tempConfig.cleanup();
});

const baseConfig: AppConfig = {
  ...createEmptyConfig(),
  defaultCityId: "city-1",
  cities: [
    {
      id: "city-1",
      name: "Ottawa",
      admin1: "Ontario",
      country: "Canadá",
      latitude: 45.41117,
      longitude: -75.69812,
    },
    {
      id: "city-2",
      name: "Toronto",
      admin1: "Ontario",
      country: "Canadá",
      latitude: 43.6532,
      longitude: -79.3832,
    },
  ],
};

test("setDefaultCityFlow avisa si no hay ciudades guardadas", async () => {
  const config = createEmptyConfig();
  const prompt = createFakePrompt([]);

  const { result, logs } = await captureLogs(() =>
    setDefaultCityFlow(config, prompt),
  );

  expect(result).toBe(config);
  expect(logs.join("\n")).toContain("No hay ciudades guardadas");
});

test("setDefaultCityFlow cambia la ciudad default y la guarda", async () => {
  const prompt = createFakePrompt(["2"]);

  const { result, logs } = await captureLogs(() =>
    setDefaultCityFlow(baseConfig, prompt),
  );

  expect(result.defaultCityId).toBe("city-2");
  expect(result.cities).toEqual(baseConfig.cities);
  expect(logs.join("\n")).toContain(
    "Ciudad default establecida: Toronto, Ontario, Canadá.",
  );

  const saved = JSON.parse(
    await readFile(tempConfig.file, "utf8"),
  ) as AppConfig;
  expect(saved).toEqual(result);
});

test("setDefaultCityFlow avisa si la ciudad ya es la default", async () => {
  const prompt = createFakePrompt(["1"]);

  const { result, logs } = await captureLogs(() =>
    setDefaultCityFlow(baseConfig, prompt),
  );

  expect(result).toBe(baseConfig);
  expect(logs.join("\n")).toContain("ya es la ciudad default");
});

test("setDefaultCityFlow cancela si se elige 0", async () => {
  const prompt = createFakePrompt(["0"]);

  const { result, logs } = await captureLogs(() =>
    setDefaultCityFlow(baseConfig, prompt),
  );

  expect(result).toBe(baseConfig);
  expect(logs.join("\n")).toContain("Operación cancelada.");
});
