const isNumber = (value) => typeof value === "number" && Number.isFinite(value);
const rounded = (value) => Math.round(value) || 0;
const temperature = (celsius, units) =>
  units === "imperial" ? (celsius * 9) / 5 + 32 : celsius;

export function formatLocationContext(location, peers = []) {
  const context = [location.region, location.country]
    .filter(Boolean)
    .join(", ");
  const coordinates = `${location.latitude.toFixed(2)}°, ${location.longitude.toFixed(2)}°`;
  const ambiguous = peers.some(
    (other) =>
      other.id !== location.id &&
      other.name === location.name &&
      other.region === location.region &&
      other.country === location.country,
  );
  return context
    ? `${context}${ambiguous ? ` · ${coordinates}` : ""}`
    : coordinates;
}

export function formatTemperature(celsius, units = "metric") {
  if (!isNumber(celsius)) return "—";
  return `${rounded(temperature(celsius, units))}°${units === "imperial" ? "F" : "C"}`;
}

export function formatDegrees(celsius, units = "metric") {
  return isNumber(celsius) ? `${rounded(temperature(celsius, units))}°` : "—";
}

export function formatWind(kmh, units = "metric") {
  if (!isNumber(kmh)) return "Unavailable";
  return units === "imperial"
    ? `${rounded(kmh / 1.609344)} mph`
    : `${rounded(kmh)} km/h`;
}

export function formatPercent(value) {
  return isNumber(value) ? `${rounded(value)}%` : "Unavailable";
}

export function formatWindDirection(degrees) {
  if (!isNumber(degrees)) return "Unavailable";
  const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return directions[Math.round((((degrees % 360) + 360) % 360) / 45) % 8];
}

function formatTimestamp(time, timezone, options) {
  if (!isNumber(time)) return "Unavailable";
  try {
    return new Intl.DateTimeFormat("en-US", {
      ...options,
      timeZone: timezone,
    }).format(new Date(time * 1000));
  } catch {
    return "Unavailable";
  }
}

export function formatTime(time, timezone) {
  return formatTimestamp(time, timezone, {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatDay(time, timezone) {
  return formatTimestamp(time, timezone, { weekday: "short" });
}

export function formatDate(time, timezone) {
  return formatTimestamp(time, timezone, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}
