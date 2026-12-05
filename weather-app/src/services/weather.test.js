import { describe, expect, it, vi } from "vitest";
import { getWeather, normalizeForecast, searchLocations } from "./weather";
import {
  berlin,
  jsonResponse,
  makeForecastResponse,
  normalizedBerlin,
  startTime,
} from "../test/fixtures";

describe("location search", () => {
  it("encodes a submitted query and returns a provider-independent location", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ results: [berlin] }));
    vi.stubGlobal("fetch", fetchMock);

    expect(await searchLocations("  Berlin & Mitte  ")).toEqual([
      normalizedBerlin,
    ]);
    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.origin).toBe("https://geocoding-api.open-meteo.com");
    expect(url.searchParams.get("name")).toBe("Berlin & Mitte");
  });

  it.each(["", "   ", "a"])(
    "prevents an empty or too-short search: %j",
    async (query) => {
      const fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);
      expect(await searchLocations(query)).toEqual([]);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it("accepts the API no-results object", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ generationtime_ms: 0.1 })),
    );
    expect(await searchLocations("Notarealplace")).toEqual([]);
  });

  it("rejects malformed results", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(jsonResponse({ results: [{ name: "Berlin" }] })),
    );
    await expect(searchLocations("Berlin")).rejects.toThrow(/invalid/i);
  });

  it("reports an HTTP failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({}, 503)));
    await expect(searchLocations("Berlin")).rejects.toThrow();
  });

  it("preserves cancellation rather than turning it into a network error", async () => {
    const controller = new AbortController();
    const aborted = new DOMException("Aborted", "AbortError");
    const fetchMock = vi.fn().mockRejectedValue(aborted);
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      searchLocations("Berlin", { signal: controller.signal }),
    ).rejects.toBe(aborted);
    expect(fetchMock.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
  });
});

describe("forecast transformation", () => {
  it("returns 24 hours beginning with the current interval and seven complete days", () => {
    const result = normalizeForecast(makeForecastResponse());
    expect(result.timezone).toBe("UTC");
    expect(result.hourly).toHaveLength(24);
    expect(result.hourly[0]).toMatchObject({
      time: startTime + 12 * 3600,
      temperature: 12,
      precipitationProbability: 12,
      condition: { icon: "cloud-sun" },
      isDay: true,
    });
    expect(result.hourly.at(-1).time).toBe(startTime + 35 * 3600);
    expect(result.current).toMatchObject({
      temperature: 20,
      feelsLike: 18,
      humidity: 65,
      windDirection: 225,
      precipitationProbability: 12,
    });
    expect(result.daily).toHaveLength(7);
    expect(result.daily[0]).toMatchObject({
      high: 22,
      low: 12,
      precipitationProbability: 10,
      sunrise: startTime + 7 * 3600,
      sunset: startTime + 17 * 3600,
    });
    expect(result.daily[2].condition.icon).toBe("rain");
  });

  it("preserves missing precipitation and polar sun events as unavailable", () => {
    const raw = makeForecastResponse();
    raw.hourly.precipitation_probability = raw.hourly.time.map(() => null);
    raw.daily.precipitation_probability_max[0] = null;
    raw.daily.sunrise[0] = null;
    raw.daily.sunset[0] = null;
    const result = normalizeForecast(raw);
    expect(result.current.precipitationProbability).toBeNull();
    expect(result.hourly[0].precipitationProbability).toBeNull();
    expect(result.daily[0]).toMatchObject({
      precipitationProbability: null,
      sunrise: null,
      sunset: null,
    });
  });

  it("selects the containing hour in a timezone with a fractional UTC offset", () => {
    const raw = makeForecastResponse();
    raw.timezone = "Asia/Kathmandu";
    raw.hourly.time = raw.hourly.time.map((time) => time + 15 * 60);
    raw.current.time = startTime + 12 * 3600 + 30 * 60;
    expect(normalizeForecast(raw).hourly[0].time).toBe(
      startTime + 12 * 3600 + 15 * 60,
    );
  });

  it("handles optional arrays omitted by the provider", () => {
    const raw = makeForecastResponse();
    delete raw.hourly.precipitation_probability;
    delete raw.daily.precipitation_probability_max;
    delete raw.daily.sunrise;
    delete raw.daily.sunset;
    const result = normalizeForecast(raw);
    expect(result.current.precipitationProbability).toBeNull();
    expect(result.daily[0]).toMatchObject({
      precipitationProbability: null,
      sunrise: null,
      sunset: null,
    });
  });

  it("keeps daily calendar labels correct when a forecast crosses the fall DST change", () => {
    const raw = makeForecastResponse();
    const shift = Date.UTC(2026, 9, 31, 4) / 1000 - startTime;
    raw.timezone = "America/New_York";
    raw.current.time += shift;
    raw.hourly.time = raw.hourly.time.map((time) => time + shift);
    raw.daily.time = raw.daily.time.map((time) => time + shift);
    raw.daily.sunrise = raw.daily.sunrise.map((time) => time + shift);
    raw.daily.sunset = raw.daily.sunset.map((time) => time + shift);
    const result = normalizeForecast(raw);
    const weekday = new Intl.DateTimeFormat("en-US", {
      timeZone: result.timezone,
      weekday: "short",
    });
    expect(
      result.daily
        .slice(0, 3)
        .map((day) => weekday.format(new Date(day.time * 1000))),
    ).toEqual(["Sat", "Sun", "Mon"]);
  });

  it("rejects misaligned arrays and invalid timezone data before rendering", () => {
    const raw = makeForecastResponse();
    raw.hourly.temperature_2m.pop();
    expect(() => normalizeForecast(raw)).toThrow(/invalid/i);
    const badTimezone = makeForecastResponse();
    badTimezone.timezone = "Not/A_Zone";
    expect(() => normalizeForecast(badTimezone)).toThrow(/invalid/i);
  });

  it("recognizes polar API midnight placeholders as absent sun events", () => {
    const raw = makeForecastResponse();
    raw.daily.sunrise[0] = raw.daily.time[0];
    raw.daily.sunset[0] = raw.daily.time[0];
    expect(normalizeForecast(raw).daily[0]).toMatchObject({
      sunrise: null,
      sunset: null,
    });
  });

  it("requests keyless, metric data with an explicit local timezone and Unix timestamps", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse(makeForecastResponse()));
    vi.stubGlobal("fetch", fetchMock);
    const controller = new AbortController();
    const result = await getWeather(normalizedBerlin, {
      signal: controller.signal,
    });
    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.origin).toBe("https://api.open-meteo.com");
    expect(url.searchParams.get("timezone")).toBe("auto");
    expect(url.searchParams.get("timeformat")).toBe("unixtime");
    expect(url.searchParams.get("forecast_days")).toBe("7");
    expect(url.searchParams.has("apikey")).toBe(false);
    expect(fetchMock.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
    expect(result.daily).toHaveLength(7);
  });

  it("reports a malformed JSON response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => {
          throw new SyntaxError("Bad JSON");
        },
      }),
    );
    await expect(getWeather(normalizedBerlin)).rejects.toThrow(/invalid/i);
  });
});

describe("request cancellation and deadlines", () => {
  it("times out a hanging network request even when the transport ignores abort", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn(() => new Promise(() => {}));
    vi.stubGlobal("fetch", fetchMock);
    const request = searchLocations("Berlin");
    const rejection = expect(request).rejects.toThrow(/taking too long/i);
    await vi.advanceTimersByTimeAsync(15000);
    await rejection;
    expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(true);
  });

  it("also times out a response whose JSON body never finishes", async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue({ ok: true, json: () => new Promise(() => {}) }),
    );
    const request = getWeather(normalizedBerlin);
    const rejection = expect(request).rejects.toThrow(/taking too long/i);
    await vi.advanceTimersByTimeAsync(15000);
    await rejection;
  });

  it("forwards external cancellation and settles even when fetch ignores its signal", async () => {
    const fetchMock = vi.fn(() => new Promise(() => {}));
    vi.stubGlobal("fetch", fetchMock);
    const controller = new AbortController();
    const request = searchLocations("Berlin", { signal: controller.signal });
    const rejection = expect(request).rejects.toMatchObject({
      name: "AbortError",
    });
    controller.abort();
    await rejection;
    expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(true);
  });

  it("does not issue a network request when the signal is already aborted", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const controller = new AbortController();
    controller.abort();
    await expect(
      searchLocations("Berlin", { signal: controller.signal }),
    ).rejects.toMatchObject({ name: "AbortError" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
