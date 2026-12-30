import { chooseFromList } from "../presentation/input.ts";
import type { Prompt } from "../presentation/input.ts";
import {
  showError,
  showSuccess,
  showWarning,
} from "../presentation/output.ts";
import { setDefaultCity } from "../storage/citiesStorage.ts";
import { saveConfig } from "../storage/settingsStorage.ts";
import type { AppConfig } from "../types/Config.ts";
import { describeError } from "../utils/errors.ts";
import { formatCityLabel } from "../utils/format.ts";
import { listCities } from "./listCities.ts";

export async function setDefaultCityFlow(
  config: AppConfig,
  prompt: Prompt,
): Promise<AppConfig> {
  if (config.cities.length === 0) {
    showError("  No hay ciudades guardadas. Usa la opción 3 para agregar una.");
    return config;
  }

  listCities(config);

  const selectedIndex = await chooseFromList(
    prompt,
    config.cities.length,
    "  Selecciona la nueva ciudad default: ",
    "Operación cancelada.",
  );

  if (selectedIndex === null) {
    return config;
  }

  const city = config.cities[selectedIndex];

  if (!city) {
    return config;
  }

  const label = formatCityLabel(city);

  if (config.defaultCityId === city.id) {
    showWarning(`  ${label} ya es la ciudad default.`);
    return config;
  }

  const nextConfig = setDefaultCity(config, city.id);

  try {
    await saveConfig(nextConfig);
  } catch (error) {
    showError(
      `  No se pudo establecer la ciudad default: ${describeError(error)}.`,
    );
    return config;
  }

  showSuccess(`  Ciudad default establecida: ${label}.`);
  return nextConfig;
}
