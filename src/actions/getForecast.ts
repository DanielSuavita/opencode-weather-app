import { getForecast } from "../api/weather.ts";
import { showError, showMessage } from "../presentation/output.ts";
import type { AppConfig } from "../types/Config.ts";
import { describeError } from "../utils/errors.ts";
import { formatCityLabel, renderForecast } from "../utils/format.ts";

export async function showDefaultForecast(config: AppConfig): Promise<void> {
  if (config.cities.length === 0) {
    showError("  No hay ciudades guardadas. Usa la opción 3 para agregar una.");
    return;
  }

  const city =
    config.cities.find((candidate) => candidate.id === config.defaultCityId) ??
    config.cities[0];

  if (!city) {
    return;
  }

  const label = formatCityLabel(city);
  showMessage(`  Consultando el pronóstico de ${label}...`);

  try {
    const days = await getForecast(city);
    showMessage(renderForecast(days, config.unit));
  } catch (error) {
    showError(
      `  No se pudo obtener el pronóstico de ${label}: ${describeError(error)}.`,
    );
  }
}
