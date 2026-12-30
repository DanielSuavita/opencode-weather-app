import { showError, showSuccess } from "../presentation/output.ts";
import { saveConfig, setTemperatureUnit } from "../storage/settingsStorage.ts";
import type { AppConfig, TemperatureUnit } from "../types/Config.ts";
import { describeError } from "../utils/errors.ts";
import { unitSymbol } from "../utils/format.ts";

export async function toggleUnitFlow(config: AppConfig): Promise<AppConfig> {
  const nextUnit: TemperatureUnit =
    config.unit === "celsius" ? "fahrenheit" : "celsius";
  const nextConfig = setTemperatureUnit(config, nextUnit);

  try {
    await saveConfig(nextConfig);
  } catch (error) {
    showError(`  No se pudo cambiar la unidad: ${describeError(error)}.`);
    return config;
  }

  showSuccess(
    `  Unidad de temperatura cambiada a ${unitSymbol(nextUnit)}.`,
  );
  return nextConfig;
}
