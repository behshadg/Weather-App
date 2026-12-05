import WeatherIcon from "./WeatherIcon";
import Icon from "./Icon";
import { formatDay, formatDegrees, formatPercent } from "../utils/format";

export default function DailyForecast({ days, timezone, units }) {
  const minimum = Math.min(...days.map((day) => day.low));
  const maximum = Math.max(...days.map((day) => day.high));
  const range = maximum - minimum || 1;
  return (
    <section
      className="forecast-section daily-section"
      aria-labelledby="daily-title"
    >
      <div className="section-heading">
        <h3 id="daily-title">A week ahead</h3>
        <span>7-day forecast</span>
      </div>
      <ol className="daily-list">
        {days.map((day, index) => (
          <li key={day.time}>
            <time dateTime={new Date(day.time * 1000).toISOString()}>
              {index === 0 ? "Today" : formatDay(day.time, timezone)}
            </time>
            <span className="daily-condition">
              <WeatherIcon condition={day.condition} />
              <span>{day.condition.label}</span>
            </span>
            <span className="daily-rain">
              <Icon name="drop" />
              <span className="sr-only">Precipitation chance </span>
              {formatPercent(day.precipitationProbability)}
            </span>
            <span className="daily-low">
              <span className="sr-only">Low </span>
              {formatDegrees(day.low, units)}
            </span>
            <span className="temperature-track" aria-hidden="true">
              <span
                style={{
                  left: `${((day.low - minimum) / range) * 100}%`,
                  width: `${Math.max(((day.high - day.low) / range) * 100, 3)}%`,
                }}
              />
            </span>
            <strong className="daily-high">
              <span className="sr-only">High </span>
              {formatDegrees(day.high, units)}
            </strong>
          </li>
        ))}
      </ol>
      <p className="forecast-note">
        Forecasts can change. All times are local to the selected location.
      </p>
    </section>
  );
}
