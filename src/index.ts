import { addCityFlow } from "./actions/addCity.ts";
import { showDefaultForecast } from "./actions/getForecast.ts";
import { showAllWeather, showDefaultWeather } from "./actions/getWeather.ts";
import { removeCityFlow } from "./actions/removeCity.ts";
import { setDefaultCityFlow } from "./actions/setDefaultCity.ts";
import { toggleUnitFlow } from "./actions/toggleUnit.ts";
import { createPrompt } from "./presentation/input.ts";
import { parseMenuOption, renderMenu } from "./presentation/menu.ts";
import {
  showError,
  showMessage,
  showSuccess,
  showWarning,
} from "./presentation/output.ts";
import { loadConfig } from "./storage/settingsStorage.ts";
import type { AppConfig } from "./types/Config.ts";
import { red } from "./utils/colors.ts";
import { describeError } from "./utils/errors.ts";

async function main(): Promise<void> {
  const prompt = createPrompt();

  try {
    let config: AppConfig;

    try {
      const loaded = await loadConfig();
      config = loaded.config;

      if (loaded.warning) {
        showWarning(`\n  Aviso: ${loaded.warning}`);
      }
    } catch (error) {
      showError(
        `\n  No se pudo iniciar la aplicación: ${describeError(error)}.`,
      );
      process.exitCode = 1;
      return;
    }

    let isFirstMenu = true;

    while (!prompt.isClosed()) {
      if (!isFirstMenu) {
        showMessage("");
      }
      isFirstMenu = false;

      showMessage(renderMenu(config.cities.length, config.unit));

      const answer = await prompt.ask("  Selecciona una opción: ");

      if (answer === null) {
        break;
      }

      const option = parseMenuOption(answer);

      if (option === "exit") {
        showSuccess("  ¡Hasta luego!");
        break;
      }

      showMessage("");

      switch (option) {
        case "defaultWeather":
          await showDefaultWeather(config);
          break;
        case "allWeather":
          await showAllWeather(config);
          break;
        case "addCity":
          config = await addCityFlow(config, prompt);
          break;
        case "removeCity":
          config = await removeCityFlow(config, prompt);
          break;
        case "setDefaultCity":
          config = await setDefaultCityFlow(config, prompt);
          break;
        case "forecast":
          await showDefaultForecast(config);
          break;
        case "settings":
          config = await toggleUnitFlow(config);
          break;
        case null:
          showError(
            "  Opción no válida. Elige una de las opciones del menú.",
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
