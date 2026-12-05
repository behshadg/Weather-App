import { describe, expect, it, vi } from "vitest";
import {
  readRecentLocations,
  readUnits,
  saveRecentLocations,
  saveUnits,
} from "./storage";
import { normalizedBerlin } from "../test/fixtures";

describe("local preferences", () => {
  it("round-trips recent locations and unit preferences", () => {
    saveRecentLocations([normalizedBerlin]);
    saveUnits("imperial");
    expect(readRecentLocations()).toEqual([normalizedBerlin]);
    expect(readUnits()).toBe("imperial");
  });

  it("recovers from malformed history and unsupported unit preferences", () => {
    localStorage.setItem("weather.recent.v1", "{broken JSON");
    localStorage.setItem("weather.units.v1", "kelvin");
    expect(readRecentLocations()).toEqual([]);
    expect(readUnits()).toBe("metric");
  });

  it("rejects saved entries with invalid coordinates instead of trusting stored data", () => {
    localStorage.setItem(
      "weather.recent.v1",
      JSON.stringify([
        { ...normalizedBerlin, latitude: 999 },
        { name: "Missing fields" },
        normalizedBerlin,
      ]),
    );
    expect(readRecentLocations()).toEqual([normalizedBerlin]);
  });

  it("keeps the app usable when browser storage is unavailable", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("Blocked", "SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Full", "QuotaExceededError");
    });
    expect(readRecentLocations()).toEqual([]);
    expect(readUnits()).toBe("metric");
    expect(() => saveRecentLocations([normalizedBerlin])).not.toThrow();
    expect(() => saveUnits("imperial")).not.toThrow();
  });
});
