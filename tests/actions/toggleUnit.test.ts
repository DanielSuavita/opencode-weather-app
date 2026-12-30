import {
  afterAll,
  beforeAll,
  expect,
  test,
} from "bun:test";
import { readFile } from "node:fs/promises";
import { toggleUnitFlow } from "../../src/actions/toggleUnit.ts";
import { createEmptyConfig } from "../../src/storage/settingsStorage.ts";
import type { AppConfig } from "../../src/types/Config.ts";
import { captureLogs } from "../helpers/fakePrompt.ts";
import { setupTempConfig } from "../helpers/tempConfig.ts";
import type { TempConfigEnv } from "../helpers/tempConfig.ts";

let tempConfig: TempConfigEnv;

beforeAll(async () => {
  tempConfig = await setupTempConfig();
});

afterAll(async () => {
  await tempConfig.cleanup();
});

test("toggleUnitFlow cambia de celsius a fahrenheit y guarda el cambio", async () => {
  const config = createEmptyConfig();

  const { result, logs } = await captureLogs(() => toggleUnitFlow(config));

  expect(result.unit).toBe("fahrenheit");
  expect(config.unit).toBe("celsius");
  expect(result).not.toBe(config);
  expect(logs.join("\n")).toContain("°F");

  const saved = JSON.parse(
    await readFile(tempConfig.file, "utf8"),
  ) as AppConfig;
  expect(saved.unit).toBe("fahrenheit");
});

test("toggleUnitFlow cambia de fahrenheit a celsius y guarda el cambio", async () => {
  const config: AppConfig = {
    ...createEmptyConfig(),
    unit: "fahrenheit",
  };

  const { result, logs } = await captureLogs(() => toggleUnitFlow(config));

  expect(result.unit).toBe("celsius");
  expect(logs.join("\n")).toContain("°C");

  const saved = JSON.parse(
    await readFile(tempConfig.file, "utf8"),
  ) as AppConfig;
  expect(saved.unit).toBe("celsius");
});
