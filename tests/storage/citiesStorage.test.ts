import { expect, test } from "bun:test";
import {
  addCity,
  findDuplicateCity,
  parseCity,
  removeCity,
  setDefaultCity,
} from "../../src/storage/citiesStorage.ts";
import { createEmptyConfig } from "../../src/storage/settingsStorage.ts";
import type { City } from "../../src/types/City.ts";
import type { AppConfig } from "../../src/types/Config.ts";

const ottawa: City = {
  id: "city-1",
  name: "Ottawa",
  admin1: "Ontario",
  country: "Canadá",
  latitude: 45.41117,
  longitude: -75.69812,
};

const toronto: City = {
  id: "city-2",
  name: "Toronto",
  admin1: "Ontario",
  country: "Canadá",
  latitude: 43.6532,
  longitude: -79.3832,
};

test("parseCity acepta una ciudad válida completa", () => {
  expect(parseCity(ottawa)).toEqual(ottawa);
});

test("parseCity acepta una ciudad sin admin1 ni country", () => {
  const minimal = {
    id: "city-3",
    name: "Lima",
    latitude: -12.0464,
    longitude: -77.0428,
  };

  expect(parseCity(minimal)).toEqual(minimal);
});

test("parseCity descarta admin1 y country vacíos", () => {
  const parsed = parseCity({
    ...ottawa,
    admin1: "   ",
    country: "",
  });

  expect(parsed).not.toBeNull();
  expect(parsed?.admin1).toBeUndefined();
  expect(parsed?.country).toBeUndefined();
});

test("parseCity rechaza valores inválidos", () => {
  expect(parseCity(null)).toBeNull();
  expect(parseCity("texto")).toBeNull();
  expect(parseCity([])).toBeNull();
  expect(parseCity({})).toBeNull();
  expect(parseCity({ ...ottawa, id: "" })).toBeNull();
  expect(parseCity({ ...ottawa, id: 123 })).toBeNull();
  expect(parseCity({ ...ottawa, name: "  " })).toBeNull();
  expect(parseCity({ ...ottawa, latitude: "45" })).toBeNull();
  expect(parseCity({ ...ottawa, latitude: 91 })).toBeNull();
  expect(parseCity({ ...ottawa, latitude: -91 })).toBeNull();
  expect(parseCity({ ...ottawa, latitude: Number.NaN })).toBeNull();
  expect(parseCity({ ...ottawa, longitude: 181 })).toBeNull();
  expect(parseCity({ ...ottawa, longitude: -181 })).toBeNull();
  expect(parseCity({ ...ottawa, admin1: 42 })).toBeNull();
  expect(parseCity({ ...ottawa, country: false })).toBeNull();
});

test("addCity agrega la ciudad y la vuelve default si no había default", () => {
  const next = addCity(createEmptyConfig(), ottawa);

  expect(next.cities).toEqual([ottawa]);
  expect(next.defaultCityId).toBe("city-1");
});

test("addCity respeta el defaultCityId existente", () => {
  const config: AppConfig = {
    ...createEmptyConfig(),
    defaultCityId: "city-2",
    cities: [toronto],
  };

  const next = addCity(config, ottawa);

  expect(next.cities).toEqual([toronto, ottawa]);
  expect(next.defaultCityId).toBe("city-2");
});

test("removeCity elimina la ciudad indicada sin tocar el default", () => {
  const config: AppConfig = {
    ...createEmptyConfig(),
    defaultCityId: "city-1",
    cities: [ottawa, toronto],
  };

  const next = removeCity(config, "city-2");

  expect(next.cities).toEqual([ottawa]);
  expect(next.defaultCityId).toBe("city-1");
});

test("removeCity promueve la primera ciudad restante si se elimina la default", () => {
  const config: AppConfig = {
    ...createEmptyConfig(),
    defaultCityId: "city-1",
    cities: [ottawa, toronto],
  };

  const next = removeCity(config, "city-1");

  expect(next.cities).toEqual([toronto]);
  expect(next.defaultCityId).toBe("city-2");
});

test("removeCity deja defaultCityId en null si no quedan ciudades", () => {
  const config: AppConfig = {
    ...createEmptyConfig(),
    defaultCityId: "city-1",
    cities: [ottawa],
  };

  const next = removeCity(config, "city-1");

  expect(next.cities).toEqual([]);
  expect(next.defaultCityId).toBeNull();
});

test("setDefaultCity cambia el default si la ciudad existe", () => {
  const config: AppConfig = {
    ...createEmptyConfig(),
    defaultCityId: "city-1",
    cities: [ottawa, toronto],
  };

  const next = setDefaultCity(config, "city-2");

  expect(next.defaultCityId).toBe("city-2");
  expect(next.cities).toEqual([ottawa, toronto]);
});

test("setDefaultCity devuelve la misma configuración si el id no existe", () => {
  const config: AppConfig = {
    ...createEmptyConfig(),
    defaultCityId: "city-1",
    cities: [ottawa],
  };

  const next = setDefaultCity(config, "desconocido");

  expect(next).toBe(config);
});

test("findDuplicateCity detecta coordenadas iguales o dentro del epsilon", () => {
  const config: AppConfig = {
    ...createEmptyConfig(),
    cities: [ottawa],
  };

  expect(
    findDuplicateCity(config, {
      latitude: ottawa.latitude,
      longitude: ottawa.longitude,
    }),
  ).toBe(ottawa);

  expect(
    findDuplicateCity(config, {
      latitude: ottawa.latitude + 0.0000001,
      longitude: ottawa.longitude - 0.0000001,
    }),
  ).toBe(ottawa);
});

test("findDuplicateCity devuelve undefined si no hay coincidencia", () => {
  const config: AppConfig = {
    ...createEmptyConfig(),
    cities: [ottawa],
  };

  expect(
    findDuplicateCity(config, { latitude: 43.6532, longitude: -79.3832 }),
  ).toBeUndefined();

  expect(
    findDuplicateCity(createEmptyConfig(), { latitude: 0, longitude: 0 }),
  ).toBeUndefined();
});
