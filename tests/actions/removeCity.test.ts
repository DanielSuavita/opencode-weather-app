import {
  afterAll,
  beforeAll,
  expect,
  test,
} from "bun:test";
import { readFile } from "node:fs/promises";
import { removeCityFlow } from "../../src/actions/removeCity.ts";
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

test("removeCityFlow avisa si no hay ciudades guardadas", async () => {
  const config = createEmptyConfig();
  const prompt = createFakePrompt([]);

  const { result, logs } = await captureLogs(() =>
    removeCityFlow(config, prompt),
  );

  expect(result).toBe(config);
  expect(logs.join("\n")).toContain("No hay ciudades guardadas");
});

test("removeCityFlow elimina la ciudad seleccionada y la guarda", async () => {
  const prompt = createFakePrompt(["2"]);

  const { result, logs } = await captureLogs(() =>
    removeCityFlow(baseConfig, prompt),
  );

  expect(result.cities.map((city) => city.id)).toEqual(["city-1"]);
  expect(result.defaultCityId).toBe("city-1");
  expect(logs.join("\n")).toContain("Ciudad eliminada: Toronto");

  const saved = JSON.parse(
    await readFile(tempConfig.file, "utf8"),
  ) as AppConfig;
  expect(saved).toEqual(result);
});

test("removeCityFlow promueve una nueva default al eliminar la actual", async () => {
  const prompt = createFakePrompt(["1"]);

  const { result, logs } = await captureLogs(() =>
    removeCityFlow(baseConfig, prompt),
  );

  expect(result.cities.map((city) => city.id)).toEqual(["city-2"]);
  expect(result.defaultCityId).toBe("city-2");
  expect(logs.join("\n")).toContain("Nueva ciudad default: Toronto");
});

test("removeCityFlow informa cuando no quedan ciudades", async () => {
  const onlyCity: AppConfig = {
    ...baseConfig,
    cities: [baseConfig.cities[0]].filter(
      (city): city is NonNullable<typeof city> => city !== undefined,
    ),
  };
  const prompt = createFakePrompt(["1"]);

  const { result, logs } = await captureLogs(() =>
    removeCityFlow(onlyCity, prompt),
  );

  expect(result.cities).toEqual([]);
  expect(result.defaultCityId).toBeNull();
  expect(logs.join("\n")).toContain("No quedan ciudades guardadas.");
});

test("removeCityFlow cancela si se elige 0", async () => {
  const prompt = createFakePrompt(["0"]);

  const { result, logs } = await captureLogs(() =>
    removeCityFlow(baseConfig, prompt),
  );

  expect(result).toBe(baseConfig);
  expect(logs.join("\n")).toContain("Operación cancelada.");
});
