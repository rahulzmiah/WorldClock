import { Cache, LocalStorage } from "@raycast/api";
import { useEffect, useState } from "react";
import { City, parseStoredCities } from "./cities";

// LocalStorage is the durable copy. Cache mirrors it because it can be read synchronously, which lets the
// widget draw the saved cities on its first frame, but Raycast is free to evict cache entries.
const cache = new Cache();
const KEY = "cities";

async function saveCities(cities: City[]): Promise<void> {
  const raw = JSON.stringify(cities);
  cache.set(KEY, raw);
  await LocalStorage.setItem(KEY, raw);
}

/** Brings the cache in line with LocalStorage. Resolves to the cities only when the cache was out of date. */
async function syncCacheFromStorage(): Promise<City[] | undefined> {
  const stored = await LocalStorage.getItem<string>(KEY);
  const cached = cache.get(KEY);
  if (stored === undefined) {
    if (cached !== undefined) await LocalStorage.setItem(KEY, cached);
    return undefined;
  }
  if (stored === cached) return undefined;
  cache.set(KEY, stored);
  return parseStoredCities(stored);
}

/** The saved cities, available on the first render, and a setter that persists them. */
export function useCities(): [City[], (next: City[]) => void] {
  const [cities, setCities] = useState<City[]>(() => parseStoredCities(cache.get(KEY)));

  useEffect(() => {
    let cancelled = false;
    syncCacheFromStorage().then((synced) => {
      if (synced && !cancelled) setCities(synced);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return [
    cities,
    (next) => {
      setCities(next);
      void saveCities(next);
    },
  ];
}
