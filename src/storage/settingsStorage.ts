import { randomUUID } from "node:crypto";
import { copyFile, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import type { City } from "../types/City.ts";
import type {
  AppConfig,
  LoadedConfig,
  TemperatureUnit,
} from "../types/Config.ts";
import { parseCity } from "./citiesStorage.ts";

export class ConfigError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "ConfigError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasErrorCode(error: unknown, code: string): boolean {
  return isRecord(error) && error.code === code;
}

function describeSystemError(error: unknown): string {
  if (isRecord(error) && typeof error.code === "string" && error.code.length > 0) {
    return error.code;
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message.trim();
  }

  return "error desconocido";
}

export function getConfigPath(): string {
  const override = process.env.WEATHER_CLI_CONFIG_FILE?.trim();
  if (override) {
    return resolve(override);
  }

  return join(homedir(), ".weather-cli", "config.json");
}

export function createEmptyConfig(): AppConfig {
  return {
    version: 1,
    unit: "celsius",
    defaultCityId: null,
    cities: [],
  };
}

function parseConfig(value: unknown): AppConfig | null {
  if (!isRecord(value) || value.version !== 1) {
    return null;
  }

  if (value.unit !== "celsius" && value.unit !== "fahrenheit") {
    return null;
  }

  if (!Array.isArray(value.cities)) {
    return null;
  }

  const cities: City[] = [];
  const cityIds = new Set<string>();

  for (const rawCity of value.cities) {
    const city = parseCity(rawCity);

    if (!city || cityIds.has(city.id)) {
      return null;
    }

    cityIds.add(city.id);
    cities.push(city);
  }

  let defaultCityId: string | null;

  if (value.defaultCityId === null) {
    defaultCityId = null;
  } else if (
    typeof value.defaultCityId === "string" &&
    cityIds.has(value.defaultCityId)
  ) {
    defaultCityId = value.defaultCityId;
  } else {
    return null;
  }

  if (defaultCityId === null && cities.length > 0) {
    defaultCityId = cities[0]?.id ?? null;
  }

  return {
    version: 1,
    unit: value.unit,
    defaultCityId,
    cities,
  };
}

async function backupCorruptConfig(path: string): Promise<string> {
  const backupPath = `${path}.bak`;

  try {
    await copyFile(path, backupPath);
  } catch (error) {
    throw new ConfigError(
      `no se pudo respaldar la configuración dañada (${describeSystemError(error)})`,
      { cause: error },
    );
  }

  return backupPath;
}

async function recoverCorruptConfig(path: string): Promise<LoadedConfig> {
  const backupPath = await backupCorruptConfig(path);
  const config = createEmptyConfig();

  try {
    await saveConfig(config, path);

    return {
      config,
      warning: `La configuración estaba dañada. Se guardó una copia en "${backupPath}" y se inició una configuración nueva.`,
    };
  } catch (error) {
    return {
      config,
      warning: `La configuración estaba dañada. Se guardó una copia en "${backupPath}", pero no se pudo restablecer el archivo (${describeSystemError(error)}).`,
    };
  }
}

export async function loadConfig(path = getConfigPath()): Promise<LoadedConfig> {
  let raw: string;

  try {
    raw = await readFile(path, "utf8");
  } catch (error) {
    if (hasErrorCode(error, "ENOENT")) {
      return { config: createEmptyConfig() };
    }

    throw new ConfigError(
      `no se pudo leer la configuración (${describeSystemError(error)})`,
      { cause: error },
    );
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(raw.replace(/^\uFEFF/, ""));
  } catch {
    return recoverCorruptConfig(path);
  }

  const config = parseConfig(parsed);

  if (!config) {
    return recoverCorruptConfig(path);
  }

  return { config };
}

export async function saveConfig(
  config: AppConfig,
  path = getConfigPath(),
): Promise<void> {
  const tempPath = `${path}.${randomUUID()}.tmp`;

  try {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(tempPath, `${JSON.stringify(config, null, 2)}\n`, "utf8");
    await rename(tempPath, path);
  } catch (error) {
    await rm(tempPath, { force: true }).catch(() => undefined);

    throw new ConfigError(
      `no se pudo guardar la configuración (${describeSystemError(error)})`,
      { cause: error },
    );
  }
}

export function setTemperatureUnit(
  config: AppConfig,
  unit: TemperatureUnit,
): AppConfig {
  return {
    ...config,
    unit,
  };
}
