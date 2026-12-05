import Icon from "./Icon";

export default function WeatherIcon({
  condition,
  isDay = true,
  className = "",
}) {
  const name =
    !isDay && condition.icon === "sun"
      ? "moon"
      : !isDay && condition.icon === "cloud-sun"
        ? "cloud-moon"
        : condition.icon;
  return (
    <Icon
      name={name}
      className={`weather-icon weather-icon--${name} ${className}`}
    />
  );
}
