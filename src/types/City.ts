export interface City {
  id: string;
  name: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
}

export interface PlaceLabel {
  name: string;
  admin1?: string | undefined;
  country?: string | undefined;
}
