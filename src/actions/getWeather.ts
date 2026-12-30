import { getCurrentTemperature } from "../api/weather.ts";
import { showError, showMessage } from "../presentation/output.ts";
import type { AppConfig } from "../types/Config.ts";
import { describeError } from "../utils/errors.ts";
import { formatCityLabel, formatTemperature } from "../utils/format.ts";

export async function showDefaultWeather(config: AppConfig): Promise<void> {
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
  showMessage(`  Consultando el clima de ${label}...`);

  try {
    const temperature = await getCurrentTemperature(city);
    showMessage(`  ${label}: ${formatTemperature(temperature, config.unit)}`);
  } catch (error) {
    showError(
      `  No se pudo obtener el clima de ${label}: ${describeError(error)}.`,
    );
  }
}

export async function showAllWeather(config: AppConfig): Promise<void> {
  if (config.cities.length === 0) {
    showError("  No hay ciudades guardadas. Usa la opción 3 para agregar una.");
    return;
  }

  const cityCount = config.cities.length;
  showMessage(
    `  Consultando el clima de ${cityCount} ${cityCount === 1 ? "ciudad" : "ciudades"}...`,
  );

  const results = await Promise.all(
    config.cities.map(async (city) => {
      try {
        const temperature = await getCurrentTemperature(city);
        return { city, temperature, error: null as string | null };
      } catch (error) {
        return {
          city,
          temperature: null as number | null,
          error: describeError(error),
        };
      }
    }),
  );

  for (const result of results) {
    const label = formatCityLabel(result.city);

    if (result.error === null && result.temperature !== null) {
      showMessage(
        `  ${label}: ${formatTemperature(result.temperature, config.unit)}`,
      );
    } else {
      showError(
        `  ${label}: no se pudo obtener el clima (${result.error ?? "error desconocido"}).`,
      );
    }
  }
}
