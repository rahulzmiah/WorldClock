import { isValidTimeZone } from "./time.ts";

export interface City {
  id: string;
  label: string;
  timeZone: string;
}

/** A place the user can search for and add. */
export interface Place {
  name: string;
  /** Country for well-known cities, otherwise the zone's region such as "Europe". */
  region: string;
  timeZone: string;
  keywords: string[];
}

/** The most items a widget card accepts. */
export const MAX_CITIES = 12;

export const DEFAULT_CITIES: readonly City[] = [
  { id: "default-london", label: "London", timeZone: "Europe/London" },
  { id: "default-new-york", label: "New York", timeZone: "America/New_York" },
  { id: "default-tokyo", label: "Tokyo", timeZone: "Asia/Tokyo" },
];

/** Well-known cities that share a time zone named after another city, as "Name|Country|Zone". */
const EXTRA_CITIES = `
San Francisco|United States|America/Los_Angeles
San Diego|United States|America/Los_Angeles
San Jose|United States|America/Los_Angeles
Seattle|United States|America/Los_Angeles
Portland|United States|America/Los_Angeles
Las Vegas|United States|America/Los_Angeles
Sacramento|United States|America/Los_Angeles
Salt Lake City|United States|America/Denver
Albuquerque|United States|America/Denver
Dallas|United States|America/Chicago
Houston|United States|America/Chicago
Austin|United States|America/Chicago
San Antonio|United States|America/Chicago
Minneapolis|United States|America/Chicago
St. Louis|United States|America/Chicago
Kansas City|United States|America/Chicago
Nashville|United States|America/Chicago
New Orleans|United States|America/Chicago
Milwaukee|United States|America/Chicago
Boston|United States|America/New_York
Washington, D.C.|United States|America/New_York
Philadelphia|United States|America/New_York
Miami|United States|America/New_York
Orlando|United States|America/New_York
Atlanta|United States|America/New_York
Charlotte|United States|America/New_York
Pittsburgh|United States|America/New_York
Baltimore|United States|America/New_York
Columbus|United States|America/New_York
Cleveland|United States|America/New_York
Raleigh|United States|America/New_York
Tampa|United States|America/New_York
Victoria|Canada|America/Vancouver
Calgary|Canada|America/Edmonton
Ottawa|Canada|America/Toronto
Montreal|Canada|America/Toronto
Quebec City|Canada|America/Toronto
Guadalajara|Mexico|America/Mexico_City
Rio de Janeiro|Brazil|America/Sao_Paulo
Brasília|Brazil|America/Sao_Paulo
Medellín|Colombia|America/Bogota
Cusco|Peru|America/Lima
Valparaíso|Chile|America/Santiago
Manchester|United Kingdom|Europe/London
Birmingham|United Kingdom|Europe/London
Edinburgh|United Kingdom|Europe/London
Glasgow|United Kingdom|Europe/London
Liverpool|United Kingdom|Europe/London
Leeds|United Kingdom|Europe/London
Bristol|United Kingdom|Europe/London
Cardiff|United Kingdom|Europe/London
Belfast|United Kingdom|Europe/London
Cork|Ireland|Europe/Dublin
Porto|Portugal|Europe/Lisbon
Barcelona|Spain|Europe/Madrid
Valencia|Spain|Europe/Madrid
Seville|Spain|Europe/Madrid
Lyon|France|Europe/Paris
Marseille|France|Europe/Paris
Nice|France|Europe/Paris
Toulouse|France|Europe/Paris
Antwerp|Belgium|Europe/Brussels
Rotterdam|Netherlands|Europe/Amsterdam
The Hague|Netherlands|Europe/Amsterdam
Munich|Germany|Europe/Berlin
Frankfurt|Germany|Europe/Berlin
Hamburg|Germany|Europe/Berlin
Cologne|Germany|Europe/Berlin
Stuttgart|Germany|Europe/Berlin
Düsseldorf|Germany|Europe/Berlin
Geneva|Switzerland|Europe/Zurich
Basel|Switzerland|Europe/Zurich
Bern|Switzerland|Europe/Zurich
Salzburg|Austria|Europe/Vienna
Milan|Italy|Europe/Rome
Florence|Italy|Europe/Rome
Venice|Italy|Europe/Rome
Naples|Italy|Europe/Rome
Turin|Italy|Europe/Rome
Gothenburg|Sweden|Europe/Stockholm
Bergen|Norway|Europe/Oslo
Aarhus|Denmark|Europe/Copenhagen
Kraków|Poland|Europe/Warsaw
Gdańsk|Poland|Europe/Warsaw
Thessaloniki|Greece|Europe/Athens
Ankara|Turkey|Europe/Istanbul
Saint Petersburg|Russia|Europe/Moscow
Tel Aviv|Israel|Asia/Jerusalem
Abu Dhabi|United Arab Emirates|Asia/Dubai
Jeddah|Saudi Arabia|Asia/Riyadh
Mumbai|India|Asia/Kolkata
Delhi|India|Asia/Kolkata
New Delhi|India|Asia/Kolkata
Bangalore|India|Asia/Kolkata
Bengaluru|India|Asia/Kolkata
Hyderabad|India|Asia/Kolkata
Chennai|India|Asia/Kolkata
Pune|India|Asia/Kolkata
Ahmedabad|India|Asia/Kolkata
Islamabad|Pakistan|Asia/Karachi
Lahore|Pakistan|Asia/Karachi
Chittagong|Bangladesh|Asia/Dhaka
Chiang Mai|Thailand|Asia/Bangkok
Phuket|Thailand|Asia/Bangkok
Hanoi|Vietnam|Asia/Bangkok
Da Nang|Vietnam|Asia/Ho_Chi_Minh
Bali|Indonesia|Asia/Makassar
Penang|Malaysia|Asia/Kuala_Lumpur
Cebu|Philippines|Asia/Manila
Beijing|China|Asia/Shanghai
Shenzhen|China|Asia/Shanghai
Guangzhou|China|Asia/Shanghai
Chengdu|China|Asia/Shanghai
Hangzhou|China|Asia/Shanghai
Wuhan|China|Asia/Shanghai
Osaka|Japan|Asia/Tokyo
Kyoto|Japan|Asia/Tokyo
Yokohama|Japan|Asia/Tokyo
Sapporo|Japan|Asia/Tokyo
Busan|South Korea|Asia/Seoul
Canberra|Australia|Australia/Sydney
Gold Coast|Australia|Australia/Brisbane
Wellington|New Zealand|Pacific/Auckland
Christchurch|New Zealand|Pacific/Auckland
Cape Town|South Africa|Africa/Johannesburg
Durban|South Africa|Africa/Johannesburg
Pretoria|South Africa|Africa/Johannesburg
Abuja|Nigeria|Africa/Lagos
Alexandria|Egypt|Africa/Cairo
Marrakech|Morocco|Africa/Casablanca
Mombasa|Kenya|Africa/Nairobi
`;

/** Common abbreviations people search by, for the zones they usually mean. */
const ABBREVIATIONS: Record<string, string[]> = {
  "America/Los_Angeles": ["PST", "PDT", "PT", "Pacific"],
  "America/Denver": ["MST", "MDT", "MT", "Mountain"],
  "America/Chicago": ["CST", "CDT", "CT", "Central"],
  "America/New_York": ["EST", "EDT", "ET", "Eastern"],
  "Europe/London": ["GMT", "BST", "UK"],
  "Europe/Paris": ["CET", "CEST"],
  "Europe/Berlin": ["CET", "CEST"],
  "Asia/Kolkata": ["IST", "India"],
  "Asia/Shanghai": ["CST", "China"],
  "Asia/Tokyo": ["JST", "Japan"],
  "Asia/Singapore": ["SGT"],
  "Asia/Hong_Kong": ["HKT"],
  "Australia/Sydney": ["AEST", "AEDT"],
};

/** "America/Argentina/Buenos_Aires" -> "Buenos Aires" */
export function zoneCityName(timeZone: string): string {
  return (timeZone.split("/").pop() ?? timeZone).replace(/_/g, " ");
}

function zoneRegion(timeZone: string): string {
  const segments = timeZone.split("/");
  return (segments.length > 2 ? segments[segments.length - 2] : segments[0]).replace(/_/g, " ");
}

export function extraCities(): Omit<Place, "keywords">[] {
  return EXTRA_CITIES.trim()
    .split("\n")
    .map((line) => {
      const [name, region, timeZone] = line.split("|");
      return { name, region, timeZone };
    });
}

/**
 * Everything the user can search: one place per IANA zone the runtime knows, plus the extra cities.
 * An extra city replaces a zone-derived place of the same name, since it carries the country.
 */
export function buildPlaces(timeZones: readonly string[]): Place[] {
  const places = new Map<string, Omit<Place, "keywords">>();
  for (const timeZone of timeZones) {
    if (!timeZone.includes("/") || timeZone.startsWith("Etc/")) continue;
    const name = zoneCityName(timeZone);
    places.set(name.toLowerCase(), { name, region: zoneRegion(timeZone), timeZone });
  }
  for (const city of extraCities()) places.set(city.name.toLowerCase(), city);
  places.set("utc", { name: "UTC", region: "Coordinated Universal Time", timeZone: "UTC" });

  return [...places.values()]
    .map((place) => ({
      ...place,
      keywords: [place.region, zoneCityName(place.timeZone), ...(ABBREVIATIONS[place.timeZone] ?? [])],
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function isCity(value: unknown): value is City {
  if (typeof value !== "object" || value === null) return false;
  const { id, label, timeZone } = value as Record<string, unknown>;
  return (
    typeof id === "string" &&
    id !== "" &&
    typeof label === "string" &&
    label !== "" &&
    typeof timeZone === "string" &&
    isValidTimeZone(timeZone)
  );
}

/**
 * Reads the saved list. Nothing saved yet gives the defaults; a saved empty list stays empty,
 * because the user removed everything on purpose. Unusable entries are dropped.
 */
export function parseStoredCities(raw: string | undefined): City[] {
  if (raw === undefined) return DEFAULT_CITIES.map((city) => ({ ...city }));
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isCity).slice(0, MAX_CITIES) : [];
  } catch {
    return [];
  }
}

/** Moves the item at `index` by `delta` places, returning a new array; out-of-range moves return the input. */
export function moveItem<T>(items: readonly T[], index: number, delta: number): T[] {
  const target = index + delta;
  const moved = [...items];
  if (index < 0 || index >= items.length || target < 0 || target >= items.length) return moved;
  moved.splice(target, 0, ...moved.splice(index, 1));
  return moved;
}
