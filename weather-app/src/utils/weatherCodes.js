const conditions = {
  0: ["Clear sky", "sun"],
  1: ["Mainly clear", "cloud-sun"],
  2: ["Partly cloudy", "cloud-sun"],
  3: ["Overcast", "cloud"],
  45: ["Fog", "fog"],
  48: ["Depositing rime fog", "fog"],
  51: ["Light drizzle", "rain"],
  53: ["Moderate drizzle", "rain"],
  55: ["Dense drizzle", "rain"],
  56: ["Light freezing drizzle", "rain"],
  57: ["Dense freezing drizzle", "rain"],
  61: ["Light rain", "rain"],
  63: ["Moderate rain", "rain"],
  65: ["Heavy rain", "rain"],
  66: ["Light freezing rain", "rain"],
  67: ["Heavy freezing rain", "rain"],
  71: ["Light snow", "snow"],
  73: ["Moderate snow", "snow"],
  75: ["Heavy snow", "snow"],
  77: ["Snow grains", "snow"],
  80: ["Light rain showers", "rain"],
  81: ["Moderate rain showers", "rain"],
  82: ["Violent rain showers", "rain"],
  85: ["Light snow showers", "snow"],
  86: ["Heavy snow showers", "snow"],
  95: ["Thunderstorm", "storm"],
  96: ["Thunderstorm with light hail", "storm"],
  97: ["Heavy thunderstorm", "storm"],
  99: ["Thunderstorm with heavy hail", "storm"],
};

export function getWeatherCondition(code) {
  const [label, icon] = Object.hasOwn(conditions, code)
    ? conditions[code]
    : ["Unknown conditions", "unknown"];
  return { label, icon };
}
