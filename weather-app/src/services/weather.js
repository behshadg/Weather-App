import { getWeatherCondition } from "../utils/weatherCodes.js";

const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const REQUEST_TIMEOUT_MS = 15_000;
const invalidResponse = () =>
  new Error(
    "The weather service returned an invalid response. Please try again.",
  );
const isObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const isNumber = (value) => typeof value === "number" && Number.isFinite(value);

function requireValue(value, minimum = -Infinity, maximum = Infinity) {
  if (!isNumber(value) || value < minimum || value > maximum)
    throw invalidResponse();
  return value;
}

function requireTime(value) {
  return requireValue(value, 1, 8.64e12);
}

function requireCode(value) {
  if (!Number.isInteger(value)) throw invalidResponse();
  return getWeatherCondition(value);
}

function requireDaylight(value) {
  if (value !== 0 && value !== 1) throw invalidResponse();
  return value === 1;
}

function optionalNumber(value, minimum, maximum) {
  return value == null ? null : requireValue(value, minimum, maximum);
}

function optionalTime(value) {
  return value == null || value === 0 ? null : requireTime(value);
}

function requireSeries(group, key, length, optional = false) {
  const series = group[key];
  if (optional && series == null) return Array(length).fill(null);
  if (!Array.isArray(series) || series.length !== length)
    throw invalidResponse();
  return series;
}

function requireTimes(group, minimumLength) {
  if (
    !isObject(group) ||
    !Array.isArray(group.time) ||
    group.time.length < minimumLength
  )
    throw invalidResponse();
  group.time.forEach((time, index) => {
    requireTime(time);
    if (index > 0 && time <= group.time[index - 1]) throw invalidResponse();
  });
  return group.time;
}

async function fetchData(url, signal) {
  let response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    throw new Error(
      "Unable to connect to the weather service. Check your connection and try again.",
    );
  }
  if (!response.ok) {
    throw new Error(
      response.status === 429
        ? "The weather service is busy. Please wait a moment and try again."
        : "The weather service is unavailable. Please try again.",
    );
  }
  let data;
  try {
    data = await response.json();
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    throw invalidResponse();
  }
  if (!isObject(data) || data.error) throw invalidResponse();
  return data;
}

function abortError(signal) {
  return signal?.reason?.name === "AbortError"
    ? signal.reason
    : new DOMException("The request was canceled.", "AbortError");
}

async function request(url, signal) {
  if (signal?.aborted) throw abortError(signal);
  const controller = new AbortController();
  let timer;
  let onAbort;
  const interrupted = new Promise((_, reject) => {
    onAbort = () => {
      const error = abortError(signal);
      controller.abort(error);
      reject(error);
    };
    signal?.addEventListener("abort", onAbort, { once: true });
    timer = setTimeout(() => {
      const error = new Error(
        "The weather service is taking too long. Please try again.",
      );
      controller.abort(error);
      reject(error);
    }, REQUEST_TIMEOUT_MS);
  });
  try {
    // Reading the response body can hang after fetch returns.
    return await Promise.race([fetchData(url, controller.signal), interrupted]);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}

export async function searchLocations(query, { signal } = {}) {
  const name = query.trim();
  if (name.length < 2) return [];
  const url = new URL(GEOCODING_URL);
  url.search = new URLSearchParams({
    name,
    count: "8",
    language: "en",
    format: "json",
  });
  const data = await request(url, signal);
  if (data.results === undefined) return [];
  if (!Array.isArray(data.results)) throw invalidResponse();
  const seenIds = new Set();
  return data.results.map((location) => {
    if (
      !isObject(location) ||
      !["number", "string"].includes(typeof location.id) ||
      !String(location.id).trim() ||
      typeof location.name !== "string" ||
      !location.name.trim()
    )
      throw invalidResponse();
    if (typeof location.id === "number" && !Number.isSafeInteger(location.id))
      throw invalidResponse();
    const id = String(location.id).trim();
    if (seenIds.has(id)) throw invalidResponse();
    seenIds.add(id);
    const region = location.admin1 ?? "";
    const country = location.country ?? location.country_code ?? "";
    if (typeof region !== "string" || typeof country !== "string")
      throw invalidResponse();
    return {
      id,
      name: location.name,
      region,
      country,
      latitude: requireValue(location.latitude, -90, 90),
      longitude: requireValue(location.longitude, -180, 180),
    };
  });
}

export function normalizeForecast(data) {
  if (
    !isObject(data) ||
    !isObject(data.current) ||
    typeof data.timezone !== "string" ||
    !data.timezone
  )
    throw invalidResponse();
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: data.timezone }).format();
  } catch {
    throw invalidResponse();
  }
  const current = data.current;
  const currentTime = requireTime(current.time);
  const hourlyTimes = requireTimes(data.hourly, 24);
  const hourlyTemperature = requireSeries(
    data.hourly,
    "temperature_2m",
    hourlyTimes.length,
  );
  const hourlyCodes = requireSeries(
    data.hourly,
    "weather_code",
    hourlyTimes.length,
  );
  const hourlyDaylight = requireSeries(
    data.hourly,
    "is_day",
    hourlyTimes.length,
  );
  const hourlyPrecipitation = requireSeries(
    data.hourly,
    "precipitation_probability",
    hourlyTimes.length,
    true,
  );
  const allHours = hourlyTimes.map((time, index) => ({
    time,
    temperature: requireValue(hourlyTemperature[index], -150, 100),
    condition: requireCode(hourlyCodes[index]),
    isDay: requireDaylight(hourlyDaylight[index]),
    precipitationProbability: optionalNumber(
      hourlyPrecipitation[index],
      0,
      100,
    ),
  }));
  // Local forecast hours can start partway through a UTC hour.
  const currentHourIndex = hourlyTimes.findIndex(
    (time, index) =>
      time <= currentTime &&
      currentTime < (hourlyTimes[index + 1] ?? time + 3600),
  );
  if (currentHourIndex < 0 || allHours.length - currentHourIndex < 24)
    throw invalidResponse();
  const hourly = allHours.slice(currentHourIndex, currentHourIndex + 24);

  const dailyTimes = requireTimes(data.daily, 7);
  const dailyHigh = requireSeries(
    data.daily,
    "temperature_2m_max",
    dailyTimes.length,
  );
  const dailyLow = requireSeries(
    data.daily,
    "temperature_2m_min",
    dailyTimes.length,
  );
  const dailyCodes = requireSeries(
    data.daily,
    "weather_code",
    dailyTimes.length,
  );
  const dailyPrecipitation = requireSeries(
    data.daily,
    "precipitation_probability_max",
    dailyTimes.length,
    true,
  );
  const sunrise = requireSeries(data.daily, "sunrise", dailyTimes.length, true);
  const sunset = requireSeries(data.daily, "sunset", dailyTimes.length, true);
  const daily = dailyTimes.slice(0, 7).map((time, index) => {
    const high = requireValue(dailyHigh[index], -150, 100);
    const low = requireValue(dailyLow[index], -150, 100);
    if (low > high) throw invalidResponse();
    const sunriseTime = optionalTime(sunrise[index]);
    const sunsetTime = optionalTime(sunset[index]);
    // In polar regions, Open-Meteo sometimes lists midnight for both sunrise and sunset.
    const hasSunEvents = sunriseTime !== sunsetTime;
    return {
      // Midday keeps clock changes from shifting the date label.
      time: time + 12 * 3600,
      high,
      low,
      condition: requireCode(dailyCodes[index]),
      precipitationProbability: optionalNumber(
        dailyPrecipitation[index],
        0,
        100,
      ),
      sunrise: hasSunEvents ? sunriseTime : null,
      sunset: hasSunEvents ? sunsetTime : null,
    };
  });

  return {
    timezone: data.timezone,
    current: {
      time: currentTime,
      temperature: requireValue(current.temperature_2m, -150, 100),
      feelsLike: requireValue(current.apparent_temperature, -200, 100),
      humidity: requireValue(current.relative_humidity_2m, 0, 100),
      windSpeed: requireValue(current.wind_speed_10m, 0, 500),
      windDirection: requireValue(current.wind_direction_10m, 0, 360),
      condition: requireCode(current.weather_code),
      isDay: requireDaylight(current.is_day),
      precipitationProbability: hourly[0].precipitationProbability,
    },
    hourly,
    daily,
  };
}

export async function getWeather(location, { signal } = {}) {
  const latitude = requireValue(location.latitude, -90, 90);
  const longitude = requireValue(location.longitude, -180, 180);
  const url = new URL(FORECAST_URL);
  url.search = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current:
      "temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,is_day,wind_speed_10m,wind_direction_10m",
    hourly: "temperature_2m,weather_code,precipitation_probability,is_day",
    daily:
      "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset",
    temperature_unit: "celsius",
    wind_speed_unit: "kmh",
    timezone: "auto",
    timeformat: "unixtime",
    forecast_days: "7",
  });
  return normalizeForecast(await request(url, signal));
}
