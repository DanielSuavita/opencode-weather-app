export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface ForecastDay {
  date: string;
  maxTemperature: number;
  minTemperature: number;
  weatherCode: number;
}
