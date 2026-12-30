import type { TemperatureUnit } from "../types/Config.ts";
import type { MenuOption } from "../types/MenuOption.ts";
import { cyan } from "../utils/colors.ts";
import { MENU_WIDTH } from "../utils/constants.ts";
import { unitSymbol } from "../utils/format.ts";

const MENU_LINE = "═".repeat(MENU_WIDTH);

const MENU_CHOICES: Record<string, MenuOption> = {
  "1": "defaultWeather",
  "2": "allWeather",
  "3": "addCity",
  "4": "removeCity",
  "5": "setDefaultCity",
  "6": "forecast",
  "8": "settings",
  "9": "exit",
};

export function renderMenu(
  cityCount: number,
  unit: TemperatureUnit,
): string {
  return cyan(
    [
      MENU_LINE,
      "         WEATHER CLI",
      MENU_LINE,
      "  1. Clima de ciudad default",
      `  2. Clima de todas las ciudades (${cityCount})`,
      "  3. Buscar y agregar ciudad",
      "  4. Eliminar ciudad",
      "  5. Establecer ciudad default",
      "  6. Pronóstico 7 días",
      `  8. Ajustes (${unitSymbol(unit)})`,
      "  9. Salir",
      MENU_LINE,
    ].join("\n"),
  );
}

export function parseMenuOption(raw: string): MenuOption | null {
  return MENU_CHOICES[raw.trim()] ?? null;
}
