import Icon from "./Icon";
import WeatherIcon from "./WeatherIcon";
import { formatDegrees, formatPercent, formatTime } from "../utils/format";

export default function HourlyForecast({ hours, timezone, units }) {
  return (
    <section
      className="forecast-section hourly-section"
      aria-labelledby="hourly-title"
    >
      <div className="section-heading">
        <h3 id="hourly-title">The next 24 hours</h3>
        <span>
          Local time · swipe or scroll <Icon name="arrow" />
        </span>
      </div>
      <div
        className="hourly-scroll"
        tabIndex={0}
        role="region"
        aria-label="Hourly forecast, scroll for all 24 hours"
      >
        <ol className="hourly-list">
          {hours.map((hour, index) => (
            <li key={hour.time} className={index === 0 ? "hour-current" : ""}>
              <time dateTime={new Date(hour.time * 1000).toISOString()}>
                {index === 0 ? "This hour" : formatTime(hour.time, timezone)}
              </time>
              <WeatherIcon condition={hour.condition} isDay={hour.isDay} />
              <span className="sr-only">{hour.condition.label}, </span>
              <strong>{formatDegrees(hour.temperature, units)}</strong>
              <span className="hour-rain">
                <Icon name="drop" />
                <span className="sr-only">Precipitation chance </span>
                {formatPercent(hour.precipitationProbability)}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
