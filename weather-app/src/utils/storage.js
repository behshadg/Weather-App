const RECENT_KEY = "weather.recent.v1";
const UNITS_KEY = "weather.units.v1";

function validLocation(value) {
  return (
    value &&
    typeof value.id === "string" &&
    value.id.trim().length > 0 &&
    value.id.length <= 120 &&
    typeof value.name === "string" &&
    value.name.trim().length > 0 &&
    value.name.length <= 200 &&
    typeof value.region === "string" &&
    value.region.length <= 200 &&
    typeof value.country === "string" &&
    value.country.length <= 200 &&
    Number.isFinite(value.latitude) &&
    Math.abs(value.latitude) <= 90 &&
    Number.isFinite(value.longitude) &&
    Math.abs(value.longitude) <= 180
  );
}

export function readRecentLocations() {
  try {
    const stored = JSON.parse(localStorage.getItem(RECENT_KEY));
    if (!Array.isArray(stored)) return [];
    return stored
      .filter(validLocation)
      .filter(
        (item, index, all) =>
          all.findIndex((other) => other.id === item.id) === index,
      )
      .slice(0, 5)
      .map(({ id, name, region, country, latitude, longitude }) => ({
        id,
        name,
        region,
        country,
        latitude,
        longitude,
      }));
  } catch {
    return [];
  }
}

export function saveRecentLocations(locations) {
  try {
    localStorage.setItem(
      RECENT_KEY,
      JSON.stringify(locations.filter(validLocation).slice(0, 5)),
    );
  } catch {
    // Recent places stay in memory if the browser can't save them.
  }
}

export function readUnits() {
  try {
    return localStorage.getItem(UNITS_KEY) === "imperial"
      ? "imperial"
      : "metric";
  } catch {
    return "metric";
  }
}

export function saveUnits(units) {
  try {
    localStorage.setItem(
      UNITS_KEY,
      units === "imperial" ? "imperial" : "metric",
    );
  } catch {
    // The selected units still apply until the page reloads.
  }
}
