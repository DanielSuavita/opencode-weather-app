import type { City, PlaceLabel } from "../types/City.ts";
import { green, red, yellow } from "../utils/colors.ts";
import { formatCityLabel } from "../utils/format.ts";

export function showMessage(message: string): void {
  console.log(message);
}

export function showError(message: string): void {
  console.log(red(message));
}

export function showSuccess(message: string): void {
  console.log(green(message));
}

export function showWarning(message: string): void {
  console.log(yellow(message));
}

export function renderCityList(
  cities: readonly City[],
  defaultCityId: string | null,
): string {
  return cities
    .map((city, index) => {
      const marker = city.id === defaultCityId ? " (default)" : "";
      return `  ${index + 1}. ${formatCityLabel(city)}${marker}`;
    })
    .join("\n");
}

export function renderCandidateList(places: readonly PlaceLabel[]): string {
  return places
    .map((place, index) => `  ${index + 1}. ${formatCityLabel(place)}`)
    .join("\n");
}
