import { expect, test } from "bun:test";
import {
  renderCandidateList,
  renderCityList,
} from "../../src/presentation/output.ts";
import type { City } from "../../src/types/City.ts";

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

test("renderCityList numera las ciudades y marca la default", () => {
  const output = renderCityList([ottawa, toronto], ottawa.id);
  const lines = output.split("\n");

  expect(lines).toEqual([
    "  1. Ottawa, Ontario, Canadá (default)",
    "  2. Toronto, Ontario, Canadá",
  ]);
});

test("renderCityList no marca ninguna si no hay default", () => {
  const output = renderCityList([ottawa], null);
  expect(output).toBe("  1. Ottawa, Ontario, Canadá");
});

test("renderCityList devuelve texto vacío sin ciudades", () => {
  expect(renderCityList([], null)).toBe("");
});

test("renderCandidateList numera los lugares", () => {
  const output = renderCandidateList([
    { name: "Madrid", country: "España" },
    { name: "Lima", admin1: "Lima", country: "Perú" },
  ]);

  expect(output).toBe("  1. Madrid, España\n  2. Lima, Lima, Perú");
});
