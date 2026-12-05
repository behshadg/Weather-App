export const berlin = {
  id: 2950159,
  name: "Berlin",
  admin1: "Berlin",
  country: "Germany",
  latitude: 52.52,
  longitude: 13.405,
};

export const paris = {
  id: 2988507,
  name: "Paris",
  admin1: "Île-de-France",
  country: "France",
  latitude: 48.853,
  longitude: 2.3499,
};

export const normalizedBerlin = {
  id: String(berlin.id),
  name: berlin.name,
  region: berlin.admin1,
  country: berlin.country,
  latitude: berlin.latitude,
  longitude: berlin.longitude,
};

export const startTime = Date.UTC(2026, 10, 3) / 1000;

export function makeForecastResponse() {
  const hours = Array.from(
    { length: 168 },
    (_, index) => startTime + index * 3600,
  );
  const days = Array.from(
    { length: 7 },
    (_, index) => startTime + index * 86400,
  );

  return {
    latitude: berlin.latitude,
    longitude: berlin.longitude,
    timezone: "UTC",
    timezone_abbreviation: "GMT",
    utc_offset_seconds: 0,
    current: {
      time: startTime + 12 * 3600 + 15 * 60,
      interval: 900,
      temperature_2m: 20,
      apparent_temperature: 18,
      relative_humidity_2m: 65,
      wind_speed_10m: 16.1,
      wind_direction_10m: 225,
      weather_code: 2,
      is_day: 1,
    },
    hourly: {
      time: hours,
      temperature_2m: hours.map((_, index) => 10 + (index % 10)),
      weather_code: hours.map(() => 2),
      precipitation_probability: hours.map((_, index) => index % 100),
      is_day: hours.map((_, index) =>
        index % 24 >= 7 && index % 24 < 19 ? 1 : 0,
      ),
    },
    daily: {
      time: days,
      weather_code: [2, 3, 61, 0, 45, 71, 95],
      temperature_2m_max: [22, 21, 19, 23, 20, 8, 17],
      temperature_2m_min: [12, 11, 9, 13, 10, -1, 7],
      precipitation_probability_max: [10, 20, 80, 0, 10, 90, 70],
      sunrise: days.map((time) => time + 7 * 3600),
      sunset: days.map((time) => time + 17 * 3600),
    },
  };
}

export function jsonResponse(body, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

export function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}
