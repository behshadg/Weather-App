import { describe, expect, it } from "vitest";
import {
  formatDate,
  formatDay,
  formatDegrees,
  formatPercent,
  formatTemperature,
  formatTime,
  formatWind,
  formatWindDirection,
} from "./format";

describe("unit formatting", () => {
  it("converts metric data to imperial for display", () => {
    expect(formatTemperature(20)).toBe("20°C");
    expect(formatTemperature(20, "imperial")).toBe("68°F");
    expect(formatTemperature(-40, "imperial")).toBe("-40°F");
    expect(formatDegrees(20, "imperial")).toBe("68°");
    expect(formatWind(16.1, "metric")).toBe("16 km/h");
    expect(formatWind(16.1, "imperial")).toBe("10 mph");
  });

  it("distinguishes zero from missing values", () => {
    expect(formatPercent(0)).toBe("0%");
    expect(formatPercent(null)).toBe("Unavailable");
    expect(formatTemperature(null)).toBe("—");
    expect(formatWindDirection(0)).toBe("N");
    expect(formatWindDirection(225)).toBe("SW");
    expect(formatWindDirection(360)).toBe("N");
  });
});

describe("location time formatting", () => {
  it("formats the location timezone rather than the computer timezone", () => {
    const timestamp = Date.UTC(2026, 10, 3, 1) / 1000;
    expect(formatTime(timestamp, "America/New_York")).toMatch(/8:00\s?PM/);
    expect(formatDay(timestamp, "America/New_York")).toBe("Mon");
    expect(formatDate(timestamp, "America/New_York")).toContain("November 2");
  });

  it("handles a daylight-saving transition using real timestamps", () => {
    const before = Date.UTC(2026, 2, 8, 6, 30) / 1000;
    const after = Date.UTC(2026, 2, 8, 7, 30) / 1000;
    expect(formatTime(before, "America/New_York")).toMatch(/1:30\s?AM/);
    expect(formatTime(after, "America/New_York")).toMatch(/3:30\s?AM/);
  });

  it("does not display a null sun event as midnight in 1970", () => {
    expect(formatTime(null, "UTC")).toBe("Unavailable");
  });
});
