import { randomUUID } from "node:crypto";
import { createInterface } from "node:readline/promises";
import {
  getCurrentTemperature,
  getForecast,
  searchCities,
} from "./src/api.ts";
import type { GeocodingCandidate } from "./src/api.ts";
import { green, red, yellow } from "./src/colors.ts";
import {
  addCity,
  findDuplicateCity,
  loadConfig,
  removeCity,
  saveConfig,
  setDefaultCity,
  setTemperatureUnit,
} from "./src/config.ts";
import type { AppConfig, City, TemperatureUnit } from "./src/config.ts";
import {
  describeError,
  formatCityLabel,
  formatTemperature,
  renderCandidateList,
  renderCityList,
  renderForecast,
  renderMenu,
  unitSymbol,
} from "./src/ui.ts";

interface Prompt {
  ask(question: string): Promise<string | null>;
  isClosed(): boolean;
  close(): void;
}

function createPrompt(): Prompt {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: Boolean(process.stdin.isTTY && process.stdout.isTTY),
  });
  const bufferedLines: string[] = [];
  const waiting: Array<(line: string | null) => void> = [];
  let closed = false;

  rl.on("line", (line) => {
    const resolve = waiting.shift();

    if (resolve) {
      resolve(line);
    } else {
      bufferedLines.push(line);
    }
  });

  rl.on("close", () => {
    closed = true;

    if (waiting.length > 0) {
      process.stdout.write("\n");
    }

    while (waiting.length > 0) {
      waiting.shift()?.(null);
    }
  });

  rl.on("SIGINT", () => {
    process.stdout.write("\n");
    rl.close();
    process.exit(0);
  });

  return {
    ask(question: string): Promise<string | null> {
      if (bufferedLines.length > 0) {
        process.stdout.write(question);
        return Promise.resolve(bufferedLines.shift() ?? "");
      }

      if (closed) {
        return Promise.resolve(null);
      }

      rl.setPrompt(question);
      rl.prompt();

      return new Promise((resolve) => {
        waiting.push(resolve);
      });
    },
    isClosed(): boolean {
      return closed && bufferedLines.length === 0;
    },
    close(): void {
      if (!closed) {
        rl.close();
      }
    },
  };
}

function parseNumberedChoice(raw: string, max: number): number | null {
  const trimmed = raw.trim();

  if (!/^\d+$/.test(trimmed)) {
    return null;
  }

  const value = Number(trimmed);

  if (!Number.isSafeInteger(value) || value < 0 || value > max) {
    return null;
  }

  return value;
}

async function chooseFromList(
  prompt: Prompt,
  count: number,
  question: string,
  cancelMessage: string,
): Promise<number | null> {
  while (true) {
    const answer = await prompt.ask(question);

    if (answer === null) {
      return null;
    }

    const choice = parseNumberedChoice(answer, count);

    if (choice === null) {
      console.log(
        red(`  Opción no válida. Elige un número entre 0 y ${count}.`),
      );
      continue;
    }

    if (choice === 0) {
      console.log(`  ${cancelMessage}`);
      return null;
    }

    return choice - 1;
  }
}

async function showDefaultWeather(config: AppConfig): Promise<void> {
  if (config.cities.length === 0) {
    console.log(
      red("  No hay ciudades guardadas. Usa la opción 3 para agregar una."),
    );
    return;
  }

  const city =
    config.cities.find((candidate) => candidate.id === config.defaultCityId) ??
    config.cities[0];

  if (!city) {
    return;
  }

  const label = formatCityLabel(city);
  console.log(`  Consultando el clima de ${label}...`);

  try {
    const temperature = await getCurrentTemperature(city);
    console.log(`  ${label}: ${formatTemperature(temperature, config.unit)}`);
  } catch (error) {
    console.log(
      red(`  No se pudo obtener el clima de ${label}: ${describeError(error)}.`),
    );
  }
}

async function showDefaultForecast(config: AppConfig): Promise<void> {
  if (config.cities.length === 0) {
    console.log(
      red("  No hay ciudades guardadas. Usa la opción 3 para agregar una."),
    );
    return;
  }

  const city =
    config.cities.find((candidate) => candidate.id === config.defaultCityId) ??
    config.cities[0];

  if (!city) {
    return;
  }

  const label = formatCityLabel(city);
  console.log(`  Consultando el pronóstico de ${label}...`);

  try {
    const days = await getForecast(city);
    console.log(renderForecast(days, config.unit));
  } catch (error) {
    console.log(
      red(
        `  No se pudo obtener el pronóstico de ${label}: ${describeError(error)}.`,
      ),
    );
  }
}

async function showAllWeather(config: AppConfig): Promise<void> {
  if (config.cities.length === 0) {
    console.log(
      red("  No hay ciudades guardadas. Usa la opción 3 para agregar una."),
    );
    return;
  }

  const cityCount = config.cities.length;
  console.log(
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
      console.log(
        `  ${label}: ${formatTemperature(result.temperature, config.unit)}`,
      );
    } else {
      console.log(
        red(
          `  ${label}: no se pudo obtener el clima (${result.error ?? "error desconocido"}).`,
        ),
      );
    }
  }
}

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

async function addCityFlow(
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
    console.log("  Búsqueda cancelada.");
    return config;
  }

  console.log(`  Buscando «${query}»...`);

  let candidates: GeocodingCandidate[];

  try {
    candidates = await searchCities(query);
  } catch (error) {
    console.log(
      red(`  No se pudo buscar la ciudad: ${describeError(error)}.`),
    );
    return config;
  }

  if (candidates.length === 0) {
    console.log(
      red(`  No se encontró ninguna ciudad con el nombre «${query}».`),
    );
    return config;
  }

  let chosen: GeocodingCandidate;
  const onlyCandidate = candidates[0];

  if (candidates.length === 1 && onlyCandidate) {
    chosen = onlyCandidate;
  } else {
    console.log("  Coincidencias encontradas:");
    console.log(renderCandidateList(candidates));
    console.log("  0. Cancelar");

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
    console.log(yellow(`  ${formatCityLabel(duplicate)} ya está registrada.`));
    return config;
  }

  const city = createCity(chosen);
  const isFirstCity = config.cities.length === 0;
  const nextConfig = addCity(config, city);

  try {
    await saveConfig(nextConfig);
  } catch (error) {
    console.log(
      red(`  No se pudo guardar la ciudad: ${describeError(error)}.`),
    );
    return config;
  }

  console.log(green(`  Ciudad agregada: ${formatCityLabel(city)}.`));

  if (isFirstCity) {
    console.log(green("  Se estableció como ciudad default."));
  }

  return nextConfig;
}

async function removeCityFlow(
  config: AppConfig,
  prompt: Prompt,
): Promise<AppConfig> {
  if (config.cities.length === 0) {
    console.log(
      red("  No hay ciudades guardadas. Usa la opción 3 para agregar una."),
    );
    return config;
  }

  console.log("  Ciudades guardadas:");
  console.log(renderCityList(config.cities, config.defaultCityId));
  console.log("  0. Cancelar");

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
  const nextConfig = removeCity(config, city.id);

  try {
    await saveConfig(nextConfig);
  } catch (error) {
    console.log(
      red(`  No se pudo eliminar la ciudad: ${describeError(error)}.`),
    );
    return config;
  }

  console.log(green(`  Ciudad eliminada: ${formatCityLabel(city)}.`));

  if (wasDefault) {
    const replacement = nextConfig.cities.find(
      (candidate) => candidate.id === nextConfig.defaultCityId,
    );

    if (replacement) {
      console.log(
        green(`  Nueva ciudad default: ${formatCityLabel(replacement)}.`),
      );
    } else {
      console.log("  No quedan ciudades guardadas.");
    }
  }

  return nextConfig;
}

async function setDefaultCityFlow(
  config: AppConfig,
  prompt: Prompt,
): Promise<AppConfig> {
  if (config.cities.length === 0) {
    console.log(
      red("  No hay ciudades guardadas. Usa la opción 3 para agregar una."),
    );
    return config;
  }

  console.log("  Ciudades guardadas:");
  console.log(renderCityList(config.cities, config.defaultCityId));
  console.log("  0. Cancelar");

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
    console.log(yellow(`  ${label} ya es la ciudad default.`));
    return config;
  }

  const nextConfig = setDefaultCity(config, city.id);

  try {
    await saveConfig(nextConfig);
  } catch (error) {
    console.log(
      red(`  No se pudo establecer la ciudad default: ${describeError(error)}.`),
    );
    return config;
  }

  console.log(green(`  Ciudad default establecida: ${label}.`));
  return nextConfig;
}

async function toggleUnitFlow(config: AppConfig): Promise<AppConfig> {
  const nextUnit: TemperatureUnit =
    config.unit === "celsius" ? "fahrenheit" : "celsius";
  const nextConfig = setTemperatureUnit(config, nextUnit);

  try {
    await saveConfig(nextConfig);
  } catch (error) {
    console.log(
      red(`  No se pudo cambiar la unidad: ${describeError(error)}.`),
    );
    return config;
  }

  console.log(
    green(`  Unidad de temperatura cambiada a ${unitSymbol(nextUnit)}.`),
  );
  return nextConfig;
}

async function main(): Promise<void> {
  const prompt = createPrompt();

  try {
    let config: AppConfig;

    try {
      const loaded = await loadConfig();
      config = loaded.config;

      if (loaded.warning) {
        console.log(yellow(`\n  Aviso: ${loaded.warning}`));
      }
    } catch (error) {
      console.log(
        red(`\n  No se pudo iniciar la aplicación: ${describeError(error)}.`),
      );
      process.exitCode = 1;
      return;
    }

    let isFirstMenu = true;

    while (!prompt.isClosed()) {
      if (!isFirstMenu) {
        console.log();
      }
      isFirstMenu = false;

      console.log(renderMenu(config.cities.length, config.unit));

      const answer = await prompt.ask("  Selecciona una opción: ");

      if (answer === null) {
        break;
      }

      const option = answer.trim();

      if (option === "9") {
        console.log(green("  ¡Hasta luego!"));
        break;
      }

      console.log();

      switch (option) {
        case "1":
          await showDefaultWeather(config);
          break;
        case "2":
          await showAllWeather(config);
          break;
        case "3":
          config = await addCityFlow(config, prompt);
          break;
        case "4":
          config = await removeCityFlow(config, prompt);
          break;
        case "5":
          config = await setDefaultCityFlow(config, prompt);
          break;
        case "6":
          await showDefaultForecast(config);
          break;
        case "8":
          config = await toggleUnitFlow(config);
          break;
        default:
          console.log(
            red("  Opción no válida. Elige una de las opciones del menú."),
          );
          break;
      }
    }
  } finally {
    prompt.close();
  }
}

main().catch((error: unknown) => {
  console.error(red(`\n  Error inesperado: ${describeError(error)}.`));
  process.exitCode = 1;
});
