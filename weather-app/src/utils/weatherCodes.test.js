import { describe, expect, it } from "vitest";
import { getWeatherCondition } from "./weatherCodes";

describe("WMO weather conditions", () => {
  it.each([
    [0, "sun"],
    [1, "cloud-sun"],
    [2, "cloud-sun"],
    [3, "cloud"],
    [45, "fog"],
    [48, "fog"],
    [51, "rain"],
    [57, "rain"],
    [61, "rain"],
    [67, "rain"],
    [71, "snow"],
    [77, "snow"],
    [80, "rain"],
    [86, "snow"],
    [95, "storm"],
    [97, "storm"],
    [99, "storm"],
  ])("maps WMO code %i to a useful icon and condition label", (code, icon) => {
    expect(getWeatherCondition(code)).toMatchObject({
      icon,
      label: expect.any(String),
    });
    expect(getWeatherCondition(code).label.length).toBeGreaterThan(2);
  });

  it("has a safe fallback for an unknown future weather code", () => {
    expect(getWeatherCondition(999)).toEqual({
      icon: "unknown",
      label: expect.any(String),
    });
  });
});
