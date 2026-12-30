import {
  afterAll,
  beforeAll,
  expect,
  test,
} from "bun:test";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import {
  createEmptyConfig,
  getConfigPath,
  loadConfig,
  saveConfig,
  setTemperatureUnit,
} from "../../src/storage/settingsStorage.ts";
import type { AppConfig } from "../../src/types/Config.ts";

let tempDir: string;
let originalConfigFile: string | undefined;

beforeAll(async () => {
  originalConfigFile = process.env.WEATHER_CLI_CONFIG_FILE;
  tempDir = await mkdtemp(join(tmpdir(), "weather-cli-tests-"));
  process.env.WEATHER_CLI_CONFIG_FILE = join(tempDir, "config.json");
});

afterAll(async () => {
  if (originalConfigFile === undefined) {
    delete process.env.WEATHER_CLI_CONFIG_FILE;
  } else {
    process.env.WEATHER_CLI_CONFIG_FILE = originalConfigFile;
  }

  await rm(tempDir, { recursive: true, force: true });
});

test("createEmptyConfig devuelve una configuración vacía válida", () => {
  const config = createEmptyConfig();

  expect(config).toEqual({
    version: 1,
    unit: "celsius",
    defaultCityId: null,
    cities: [],
  });
});

test("getConfigPath usa WEATHER_CLI_CONFIG_FILE si está definido", () => {
  expect(getConfigPath()).toBe(join(tempDir, "config.json"));
});

test("getConfigPath por defecto apunta a la carpeta del usuario", () => {
  const previous = process.env.WEATHER_CLI_CONFIG_FILE;
  delete process.env.WEATHER_CLI_CONFIG_FILE;

  try {
    expect(getConfigPath()).toBe(
      join(homedir(), ".weather-cli", "config.json"),
    );
  } finally {
    process.env.WEATHER_CLI_CONFIG_FILE = previous;
  }
});

test("setTemperatureUnit devuelve una configuración nueva con la unidad", () => {
  const config = createEmptyConfig();
  const next = setTemperatureUnit(config, "fahrenheit");

  expect(next.unit).toBe("fahrenheit");
  expect(config.unit).toBe("celsius");
  expect(next).not.toBe(config);
});

test("saveConfig escribe JSON y loadConfig lo recupera", async () => {
  const path = join(tempDir, "roundtrip.json");
  const config: AppConfig = {
    version: 1,
    unit: "fahrenheit",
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

  await saveConfig(config, path);

  const loaded = await loadConfig(path);

  expect(loaded.config).toEqual(config);
  expect(loaded.warning).toBeUndefined();
});

test("saveConfig escribe el archivo con formato legible", async () => {
  const path = join(tempDir, "formatted.json");
  await saveConfig(createEmptyConfig(), path);

  const content = await readFile(path, "utf8");

  expect(content.endsWith("\n")).toBe(true);
  expect(JSON.parse(content)).toEqual(createEmptyConfig());
});

test("loadConfig sin archivo devuelve una configuración vacía", async () => {
  const loaded = await loadConfig(join(tempDir, "no-existe.json"));

  expect(loaded.config).toEqual(createEmptyConfig());
  expect(loaded.warning).toBeUndefined();
});

test("loadConfig recupera un JSON dañado, avisa y guarda un respaldo", async () => {
  const path = join(tempDir, "corrupt.json");
  await writeFile(path, "{ esto no es json", "utf8");

  const loaded = await loadConfig(path);

  expect(loaded.config).toEqual(createEmptyConfig());
  expect(loaded.warning).toContain("dañada");
  expect(loaded.warning).toContain(".bak");

  const backup = await readFile(`${path}.bak`, "utf8");
  expect(backup).toBe("{ esto no es json");

  const rewritten = await readFile(path, "utf8");
  expect(JSON.parse(rewritten)).toEqual(createEmptyConfig());
});

test("loadConfig recupera una configuración con esquema inválido", async () => {
  const path = join(tempDir, "invalid-schema.json");
  await writeFile(
    path,
    JSON.stringify({ version: 2, unit: "celsius", cities: [] }),
    "utf8",
  );

  const loaded = await loadConfig(path);

  expect(loaded.config).toEqual(createEmptyConfig());
  expect(loaded.warning).toBeDefined();
});

test("loadConfig rechaza ciudades duplicadas y defaultCityId desconocido", async () => {
  const duplicatePath = join(tempDir, "duplicate-cities.json");
  await writeFile(
    duplicatePath,
    JSON.stringify({
      version: 1,
      unit: "celsius",
      defaultCityId: null,
      cities: [
        { id: "same", name: "Ottawa", latitude: 45, longitude: -75 },
        { id: "same", name: "Toronto", latitude: 43, longitude: -79 },
      ],
    }),
    "utf8",
  );

  const duplicateLoaded = await loadConfig(duplicatePath);
  expect(duplicateLoaded.config).toEqual(createEmptyConfig());
  expect(duplicateLoaded.warning).toBeDefined();

  const unknownDefaultPath = join(tempDir, "unknown-default.json");
  await writeFile(
    unknownDefaultPath,
    JSON.stringify({
      version: 1,
      unit: "celsius",
      defaultCityId: "no-existe",
      cities: [],
    }),
    "utf8",
  );

  const unknownLoaded = await loadConfig(unknownDefaultPath);
  expect(unknownLoaded.config).toEqual(createEmptyConfig());
  expect(unknownLoaded.warning).toBeDefined();
});

test("loadConfig completa el default con la primera ciudad si viene null", async () => {
  const path = join(tempDir, "default-null.json");
  await writeFile(
    path,
    JSON.stringify({
      version: 1,
      unit: "celsius",
      defaultCityId: null,
      cities: [{ id: "city-1", name: "Ottawa", latitude: 45, longitude: -75 }],
    }),
    "utf8",
  );

  const loaded = await loadConfig(path);

  expect(loaded.warning).toBeUndefined();
  expect(loaded.config.defaultCityId).toBe("city-1");
});

test("loadConfig tolera un BOM al inicio del archivo", async () => {
  const path = join(tempDir, "bom.json");
  const config = createEmptyConfig();
  await writeFile(path, `\uFEFF${JSON.stringify(config)}`, "utf8");

  const loaded = await loadConfig(path);

  expect(loaded.config).toEqual(config);
  expect(loaded.warning).toBeUndefined();
});
