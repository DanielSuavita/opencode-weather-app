import { randomUUID } from "node:crypto";
import { searchCities } from "../api/geocoding.ts";
import { chooseFromList } from "../presentation/input.ts";
import type { Prompt } from "../presentation/input.ts";
import {
  renderCandidateList,
  showError,
  showMessage,
  showSuccess,
  showWarning,
} from "../presentation/output.ts";
import {
  addCity as addCityToConfig,
  findDuplicateCity,
} from "../storage/citiesStorage.ts";
import { saveConfig } from "../storage/settingsStorage.ts";
import type { City } from "../types/City.ts";
import type { AppConfig } from "../types/Config.ts";
import type { GeocodingCandidate } from "../types/Geocoding.ts";
import { describeError } from "../utils/errors.ts";
import { formatCityLabel } from "../utils/format.ts";

function createCity(candidate: GeocodingCandidate): City {
  const city: City = {
    id: randomUUID(),
    name: candidate.name,
    latitude: candidate.latitude,
    longitude: candidate.longitude,
  };

  if (candidate.admin1) {
    city.admin1 = candidate.admin1;
  }

  if (candidate.country) {
    city.country = candidate.country;
  }

  return city;
}

export async function addCityFlow(
  config: AppConfig,
  prompt: Prompt,
): Promise<AppConfig> {
  const answer = await prompt.ask(
    "  Nombre de la ciudad (Enter para cancelar): ",
  );

  if (answer === null) {
    return config;
  }

  const query = answer.trim();

  if (query.length === 0) {
    showMessage("  Búsqueda cancelada.");
    return config;
  }

  showMessage(`  Buscando «${query}»...`);

  let candidates: GeocodingCandidate[];

  try {
    candidates = await searchCities(query);
  } catch (error) {
    showError(`  No se pudo buscar la ciudad: ${describeError(error)}.`);
    return config;
  }

  if (candidates.length === 0) {
    showError(`  No se encontró ninguna ciudad con el nombre «${query}».`);
    return config;
  }

  let chosen: GeocodingCandidate;
  const onlyCandidate = candidates[0];

  if (candidates.length === 1 && onlyCandidate) {
    chosen = onlyCandidate;
  } else {
    showMessage("  Coincidencias encontradas:");
    showMessage(renderCandidateList(candidates));
    showMessage("  0. Cancelar");

    const selectedIndex = await chooseFromList(
      prompt,
      candidates.length,
      "  Selecciona una ciudad: ",
      "Búsqueda cancelada.",
    );

    if (selectedIndex === null) {
      return config;
    }

    const selected = candidates[selectedIndex];

    if (!selected) {
      return config;
    }

    chosen = selected;
  }

  const duplicate = findDuplicateCity(config, chosen);

  if (duplicate) {
    showWarning(`  ${formatCityLabel(duplicate)} ya está registrada.`);
    return config;
  }

  const city = createCity(chosen);
  const isFirstCity = config.cities.length === 0;
  const nextConfig = addCityToConfig(config, city);

  try {
    await saveConfig(nextConfig);
  } catch (error) {
    showError(`  No se pudo guardar la ciudad: ${describeError(error)}.`);
    return config;
  }

  showSuccess(`  Ciudad agregada: ${formatCityLabel(city)}.`);

  if (isFirstCity) {
    showSuccess("  Se estableció como ciudad default.");
  }

  return nextConfig;
}
