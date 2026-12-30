import { renderCityList, showMessage } from "../presentation/output.ts";
import type { AppConfig } from "../types/Config.ts";

export function listCities(config: AppConfig): void {
  showMessage("  Ciudades guardadas:");
  showMessage(renderCityList(config.cities, config.defaultCityId));
  showMessage("  0. Cancelar");
}
