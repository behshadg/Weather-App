import { useEffect, useState } from "react";
import Icon from "./Icon";
import WeatherIcon from "./WeatherIcon";
import {
  formatDate,
  formatLocationContext,
  formatDegrees,
  formatPercent,
  formatTemperature,
  formatTime,
  formatWind,
  formatWindDirection,
} from "../utils/format";

function LocalTime({ timezone }) {
  const [now, setNow] = useState(() => Date.now() / 1000);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now() / 1000), 30000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <span>
      Local time {formatTime(now, timezone)} · {timezone.replaceAll("_", " ")}
    </span>
  );
}

export default function CurrentConditions({
  location,
  forecast,
  units,
  headingRef,
  onRefresh,
}) {
  const { current, daily, timezone } = forecast;
  const today = daily[0];
  return (
    <section className="current-section" aria-labelledby="current-title">
      <div className="forecast-heading">
        <div>
          <p className="eyebrow">YOUR DAILY OUTLOOK</p>
          <h2 ref={headingRef} tabIndex={-1}>
            {location.name}
          </h2>
          <p className="location-context">
            <Icon name="pin" />
            {formatLocationContext(location)}
          </p>
        </div>
        <button className="refresh-button" onClick={onRefresh}>
          <Icon name="refresh" />
          <span>Refresh weather</span>
        </button>
      </div>
      <div
        className={`current-card ${current.isDay ? "" : "current-card--night"}`}
      >
        <div className="current-card-top">
          <h3 id="current-title">Current conditions</h3>
          <span className="current-date">
            {formatDate(current.time, timezone)}
          </span>
        </div>
        <div className="current-overview">
          <div>
            <p className="current-temperature">
              {formatDegrees(current.temperature, units)}
              <span>{units === "metric" ? "C" : "F"}</span>
            </p>
            <p className="current-condition">{current.condition.label}</p>
            <p className="current-feels">
              Feels like {formatTemperature(current.feelsLike, units)}{" "}
              <span>·</span> H {formatDegrees(today.high, units)} / L{" "}
              {formatDegrees(today.low, units)}
            </p>
          </div>
          <WeatherIcon
            condition={current.condition}
            isDay={current.isDay}
            className="hero-weather-icon"
          />
        </div>
        <div className="current-card-bottom">
          <span>
            <Icon name="clock" />
            <LocalTime timezone={timezone} />
          </span>
          <span>Forecast updated {formatTime(current.time, timezone)}</span>
        </div>
      </div>
      <dl className="conditions-grid">
        <div className="condition-metric">
          <dt>
            <Icon name="drop" />
            Humidity
          </dt>
          <dd>{formatPercent(current.humidity)}</dd>
          <dd className="metric-note">Relative humidity</dd>
        </div>
        <div className="condition-metric">
          <dt>
            <Icon name="wind" />
            Wind
          </dt>
          <dd>{formatWind(current.windSpeed, units)}</dd>
          <dd className="metric-note">
            From {formatWindDirection(current.windDirection)}
          </dd>
        </div>
        <div className="condition-metric">
          <dt>
            <Icon name="rain" />
            Rain chance
          </dt>
          <dd>{formatPercent(current.precipitationProbability)}</dd>
          <dd className="metric-note">For the current hour</dd>
        </div>
        <div className="condition-metric sun-events">
          <dt>
            <Icon name="sunrise" />
            Sunrise & sunset
          </dt>
          <dd>
            <span>
              <Icon name="sunrise" />
              <span className="sr-only">Sunrise </span>
              {formatTime(today.sunrise, timezone)}
            </span>
            <span>
              <Icon name="sunset" />
              <span className="sr-only">Sunset </span>
              {formatTime(today.sunset, timezone)}
            </span>
          </dd>
          <dd className="metric-note">At this location</dd>
        </div>
      </dl>
    </section>
  );
}
