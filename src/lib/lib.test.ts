import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildPlaces, DEFAULT_CITIES, extraCities, MAX_CITIES, moveItem, parseStoredCities } from "./cities.ts";
import { clockHandsSvg, handAngles } from "./clock-face.ts";
import {
  dayDifference,
  formatOffset,
  formatTime,
  formatUtcOffset,
  isValidTimeZone,
  offsetMinutes,
  wallTime,
} from "./time.ts";

const winter = new Date("2026-01-13T12:00:00Z");
const summer = new Date("2026-07-14T12:00:00Z");

describe("time", () => {
  it("reads the wall-clock time of a zone", () => {
    assert.deepEqual(wallTime(winter, "Asia/Tokyo"), { year: 2026, month: 1, day: 13, minutes: 21 * 60 });
    assert.deepEqual(wallTime(new Date("2026-01-13T00:00:00Z"), "Europe/London").minutes, 0);
  });

  it("computes offsets between zones, including half hours and negatives", () => {
    assert.equal(offsetMinutes(winter, "Asia/Tokyo", "Europe/London"), 540);
    assert.equal(offsetMinutes(winter, "Asia/Kolkata", "Europe/London"), 330);
    assert.equal(offsetMinutes(winter, "America/Los_Angeles", "Europe/London"), -480);
    assert.equal(offsetMinutes(winter, "Europe/Lisbon", "Europe/London"), 0);
  });

  it("follows daylight saving from the instant, not a fixed table", () => {
    assert.equal(offsetMinutes(winter, "Europe/London", "UTC"), 0);
    assert.equal(offsetMinutes(summer, "Europe/London", "UTC"), 60);
    // The US changes clocks three weeks before the UK, so the gap narrows in between.
    assert.equal(offsetMinutes(new Date("2026-03-20T12:00:00Z"), "America/New_York", "Europe/London"), -240);
  });

  it("measures offsets across a date line", () => {
    const lateEvening = new Date("2026-01-13T20:00:00Z");
    assert.equal(dayDifference(lateEvening, "Asia/Tokyo", "Europe/London"), 1);
    assert.equal(dayDifference(lateEvening, "Europe/London", "Asia/Tokyo"), -1);
    assert.equal(dayDifference(lateEvening, "Europe/Paris", "Europe/London"), 0);
    assert.equal(offsetMinutes(lateEvening, "Asia/Tokyo", "Europe/London"), 540);
  });

  it("formats offsets", () => {
    assert.equal(formatOffset(300), "+5h");
    assert.equal(formatOffset(-480), "\u22128h");
    assert.equal(formatOffset(330), "+5:30");
    assert.equal(formatOffset(0), "");
    assert.equal(formatUtcOffset(330), "UTC+5:30");
    assert.equal(formatUtcOffset(-300), "UTC\u22125");
    assert.equal(formatUtcOffset(0), "UTC");
  });

  it("formats times in either clock", () => {
    assert.equal(formatTime(winter, "Asia/Tokyo", "24h", "en-US"), "21:00");
    assert.equal(formatTime(winter, "Asia/Tokyo", "12h", "en-US"), "9:00 PM");
    assert.equal(formatTime(new Date("2026-01-13T00:05:00Z"), "UTC", "24h", "en-US"), "00:05");
  });
});

describe("cities", () => {
  it("gives the defaults before anything is saved, and respects an emptied list", () => {
    assert.deepEqual(parseStoredCities(undefined), DEFAULT_CITIES);
    assert.deepEqual(parseStoredCities("[]"), []);
  });

  it("drops unusable entries and caps the list", () => {
    const good = { id: "a", label: "Paris", timeZone: "Europe/Paris" };
    const raw = JSON.stringify([good, { id: "b", label: "Nowhere", timeZone: "Mars/Olympus" }, { label: "No id" }, 7]);
    assert.deepEqual(parseStoredCities(raw), [good]);
    assert.deepEqual(parseStoredCities("not json"), []);
    assert.deepEqual(parseStoredCities('{"id":"a"}'), []);
    const many = Array.from({ length: 20 }, (_, i) => ({ ...good, id: String(i) }));
    assert.equal(parseStoredCities(JSON.stringify(many)).length, MAX_CITIES);
  });

  it("only lists extra cities with real zones and unique names", () => {
    const cities = extraCities();
    assert.ok(cities.length > 100);
    for (const city of cities) {
      assert.ok(city.name && city.region, `incomplete entry for ${city.timeZone}`);
      assert.ok(isValidTimeZone(city.timeZone), `${city.name} has an unknown zone ${city.timeZone}`);
    }
    assert.equal(new Set(cities.map((city) => city.name.toLowerCase())).size, cities.length);
  });

  it("builds a searchable list from zones and extra cities", () => {
    const places = buildPlaces(["America/Vancouver", "America/Argentina/Buenos_Aires", "Etc/GMT+5", "Asia/Kolkata"]);
    const byName = (name: string) => places.find((place) => place.name === name);
    assert.equal(byName("Vancouver")?.timeZone, "America/Vancouver");
    assert.equal(byName("Buenos Aires")?.region, "Argentina");
    assert.equal(byName("Mumbai")?.timeZone, "Asia/Kolkata");
    assert.ok(byName("San Francisco")?.keywords.includes("PST"));
    assert.equal(byName("UTC")?.timeZone, "UTC");
    assert.equal(byName("GMT+5"), undefined);
    assert.deepEqual(
      places.map((place) => place.name),
      places.map((place) => place.name).sort((a, b) => a.localeCompare(b)),
    );
  });

  it("moves items without mutating the input", () => {
    const items = ["a", "b", "c"];
    assert.deepEqual(moveItem(items, 0, 1), ["b", "a", "c"]);
    assert.deepEqual(moveItem(items, 2, -1), ["a", "c", "b"]);
    assert.deepEqual(moveItem(items, 0, -1), items);
    assert.deepEqual(moveItem(items, 2, 1), items);
    assert.deepEqual(items, ["a", "b", "c"]);
  });
});

describe("clock face", () => {
  it("points the hands for a 12-hour face", () => {
    assert.deepEqual(handAngles(0), { hour: 0, minute: 0 });
    assert.deepEqual(handAngles(3 * 60), { hour: 90, minute: 0 });
    assert.deepEqual(handAngles(15 * 60 + 30), { hour: 105, minute: 180 });
  });

  it("draws two hands with a single stroke width and leaves the circle to the host", () => {
    const svg = clockHandsSvg(15 * 60 + 30);
    assert.equal(svg.match(/<line /g)?.length, 2);
    assert.equal(svg.match(/<circle /g), null);
    assert.equal(svg.match(/stroke-width/g)?.length, 1);
    // At 15:30 the minute hand points straight down from the centre and stays inside the 64-unit box.
    assert.ok(svg.includes('x2="32.00" y2="57.00"'));
  });
});
