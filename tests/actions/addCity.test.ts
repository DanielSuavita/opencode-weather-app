import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  test,
} from "bun:test";
import { readFile } from "node:fs/promises";
import { addCityFlow } from "../../src/actions/addCity.ts";
import { createEmptyConfig } from "../../src/storage/settingsStorage.ts";
import type { AppConfig } from "../../src/types/Config.ts";
import { captureLogs, createFakePrompt } from "../helpers/fakePrompt.ts";
import {
  installFetchMock,
  mockFetchError,
  mockJsonResponse,
  uninstallFetchMock,
} from "../helpers/fetchMock.ts";
import { setupTempConfig } from "../helpers/tempConfig.ts";
import type { TempConfigEnv } from "../helpers/tempConfig.ts";

let tempConfig: TempConfigEnv;

beforeAll(async () => {
  tempConfig = await setupTempConfig();
});

afterAll(async () => {
  await tempConfig.cleanup();
});

beforeEach(() => {
  installFetchMock();
});

afterEach(() => {
  uninstallFetchMock();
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
  ],
};

const madridResult = [
  {
    name: "Madrid",
    admin1: "Madrid",
    country: "España",
    latitude: 40.4168,
    longitude: -3.7038,
  },
];

const springfieldResults = [
  {
    name: "Springfield",
    admin1: "Illinois",
    country: "Estados Unidos",
    latitude: 39.7817,
    longitude: -89.6501,
  },
  {
    name: "Springfield",
    admin1: "Massachusetts",
    country: "Estados Unidos",
    latitude: 42.1015,
    longitude: -72.5898,
  },
];

test("addCityFlow cancela si el prompt se cierra", async () => {
  const prompt = createFakePrompt([]);

  const { result } = await captureLogs(() => addCityFlow(baseConfig, prompt));

  expect(result).toBe(baseConfig);
});

test("addCityFlow cancela si la búsqueda está vacía", async () => {
  const prompt = createFakePrompt(["   "]);

  const { result, logs } = await captureLogs(() =>
    addCityFlow(baseConfig, prompt),
  );

  expect(result).toBe(baseConfig);
  expect(logs.join("\n")).toContain("Búsqueda cancelada.");
});

test("addCityFlow informa si falla la búsqueda", async () => {
  mockFetchError(new TypeError("sin conexión"));
  const prompt = createFakePrompt(["Madrid"]);

  const { result, logs } = await captureLogs(() =>
    addCityFlow(baseConfig, prompt),
  );

  expect(result).toBe(baseConfig);
  expect(logs.join("\n")).toContain("No se pudo buscar la ciudad");
});

test("addCityFlow informa si no hay resultados", async () => {
  mockJsonResponse(200, { results: [] });
  const prompt = createFakePrompt(["Atlantis"]);

  const { result, logs } = await captureLogs(() =>
    addCityFlow(baseConfig, prompt),
  );

  expect(result).toBe(baseConfig);
  expect(logs.join("\n")).toContain("No se encontró ninguna ciudad");
});

test("addCityFlow agrega un candidato único y lo guarda en disco", async () => {
  mockJsonResponse(200, { results: madridResult });
  const prompt = createFakePrompt(["Madrid"]);

  const { result, logs } = await captureLogs(() =>
    addCityFlow(baseConfig, prompt),
  );

  expect(result.cities).toHaveLength(2);
  expect(result.defaultCityId).toBe("city-1");

  const added = result.cities[1];
  expect(added?.name).toBe("Madrid");
  expect(added?.admin1).toBe("Madrid");
  expect(added?.country).toBe("España");
  expect(added?.latitude).toBe(40.4168);
  expect(added?.longitude).toBe(-3.7038);
  expect(added?.id).toBeTruthy();

  expect(logs.join("\n")).toContain("Ciudad agregada: Madrid, Madrid, España.");

  const saved = JSON.parse(
    await readFile(tempConfig.file, "utf8"),
  ) as AppConfig;
  expect(saved).toEqual(result);
});

test("addCityFlow establece la primera ciudad como default", async () => {
  mockJsonResponse(200, { results: madridResult });
  const config = createEmptyConfig();
  const prompt = createFakePrompt(["Madrid"]);

  const { result, logs } = await captureLogs(() =>
    addCityFlow(config, prompt),
  );

  expect(result.cities).toHaveLength(1);
  expect(result.defaultCityId).toBe(result.cities[0]?.id ?? null);
  expect(logs.join("\n")).toContain("Se estableció como ciudad default.");
});

test("addCityFlow avisa si la ciudad ya está registrada", async () => {
  mockJsonResponse(200, {
    results: [
      {
        name: "Ottawa",
        admin1: "Ontario",
        country: "Canadá",
        latitude: 45.41117,
        longitude: -75.69812,
      },
    ],
  });
  const prompt = createFakePrompt(["Ottawa"]);

  const { result, logs } = await captureLogs(() =>
    addCityFlow(baseConfig, prompt),
  );

  expect(result).toBe(baseConfig);
  expect(logs.join("\n")).toContain("ya está registrada");
});

test("addCityFlow permite elegir entre varios candidatos", async () => {
  mockJsonResponse(200, { results: springfieldResults });
  const prompt = createFakePrompt(["Springfield", "2"]);

  const { result, logs } = await captureLogs(() =>
    addCityFlow(baseConfig, prompt),
  );

  expect(result.cities).toHaveLength(2);
  expect(result.cities[1]?.name).toBe("Springfield");
  expect(result.cities[1]?.admin1).toBe("Massachusetts");
  expect(logs.join("\n")).toContain("Coincidencias encontradas:");
});

test("addCityFlow cancela la selección si se elige 0", async () => {
  mockJsonResponse(200, { results: springfieldResults });
  const prompt = createFakePrompt(["Springfield", "0"]);

  const { result, logs } = await captureLogs(() =>
    addCityFlow(baseConfig, prompt),
  );

  expect(result).toBe(baseConfig);
  expect(logs.join("\n")).toContain("Búsqueda cancelada.");
});

test("addCityFlow reintenta la selección tras una entrada inválida", async () => {
  mockJsonResponse(200, { results: springfieldResults });
  const prompt = createFakePrompt(["Springfield", "abc", "1"]);

  const { result } = await captureLogs(() =>
    addCityFlow(baseConfig, prompt),
  );

  expect(result.cities).toHaveLength(2);
  expect(result.cities[1]?.admin1).toBe("Illinois");
});
