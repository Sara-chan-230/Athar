import moroccoCitiesData from "../data/moroccoCities.json";

interface MoroccoCity {
  name: string;
  latitude: number;
  longitude: number;
}

interface MapLocation extends MoroccoCity {
  mapX: number;
  mapZ: number;
}

const MAP_BOUNDS = {
  north: 35.9,
  south: 20.7,
  west: -17.2,
  east: -1,
};

const CITY_ALIASES: Record<string, string> = {
  "al haouz": "marrakesh",
  fez: "fes",
  marrakech: "marrakesh",
  "northern coast": "tangier",
};

const normalizeName = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const cities = moroccoCitiesData.cities as MoroccoCity[];
const citiesByName = new Map(cities.map((city) => [normalizeName(city.name), city]));

export function getMoroccoMapLocation(cityName: string): MapLocation | undefined {
  const normalizedName = normalizeName(cityName);
  const canonicalName = CITY_ALIASES[normalizedName] ?? normalizedName;
  const city = citiesByName.get(canonicalName);
  if (!city) return undefined;

  return {
    ...city,
    mapX:
      ((city.longitude - MAP_BOUNDS.west) / (MAP_BOUNDS.east - MAP_BOUNDS.west)) * 12.6 -
      6.3,
    mapZ:
      ((MAP_BOUNDS.north - city.latitude) / (MAP_BOUNDS.north - MAP_BOUNDS.south)) * 7.4 -
      3.7,
  };
}
