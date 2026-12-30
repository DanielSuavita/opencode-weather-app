import { chooseFromList } from "../presentation/input.ts";
import type { Prompt } from "../presentation/input.ts";
import {
  showError,
  showMessage,
  showSuccess,
} from "../presentation/output.ts";
import {
  removeCity as removeCityFromConfig,
} from "../storage/citiesStorage.ts";
import { saveConfig } from "../storage/settingsStorage.ts";
import type { AppConfig } from "../types/Config.ts";
import { describeError } from "../utils/errors.ts";
import { formatCityLabel } from "../utils/format.ts";
import { listCities } from "./listCities.ts";

export async function removeCityFlow(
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
    "  Selecciona la ciudad a eliminar: ",
    "Operación cancelada.",
  );

  if (selectedIndex === null) {
    return config;
  }

  const city = config.cities[selectedIndex];

  if (!city) {
    return config;
  }

  const wasDefault = city.id === config.defaultCityId;
  const nextConfig = removeCityFromConfig(config, city.id);

  try {
    await saveConfig(nextConfig);
  } catch (error) {
    showError(`  No se pudo eliminar la ciudad: ${describeError(error)}.`);
    return config;
  }

  showSuccess(`  Ciudad eliminada: ${formatCityLabel(city)}.`);

  if (wasDefault) {
    const replacement = nextConfig.cities.find(
      (candidate) => candidate.id === nextConfig.defaultCityId,
    );

    if (replacement) {
      showSuccess(`  Nueva ciudad default: ${formatCityLabel(replacement)}.`);
    } else {
      showMessage("  No quedan ciudades guardadas.");
    }
  }

  return nextConfig;
}
