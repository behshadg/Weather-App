import { useEffect, useRef, useState } from "react";
import SearchBar from "./components/SearchBar";
import LocationResults from "./components/LocationResults";
import CurrentConditions from "./components/CurrentConditions";
import HourlyForecast from "./components/HourlyForecast";
import DailyForecast from "./components/DailyForecast";
import StatusContent from "./components/StatusContent";
import RecentLocations from "./components/RecentLocations";
import UnitToggle from "./components/UnitToggle";
import Icon from "./components/Icon";
import { getWeather, searchLocations } from "./services/weather";
import {
  readRecentLocations,
  readUnits,
  saveRecentLocations,
  saveUnits,
} from "./utils/storage";
import "./App.css";

function App() {
  const [query, setQuery] = useState("");
  const [view, setView] = useState({ status: "idle" });
  const [units, setUnits] = useState(readUnits);
  const [recent, setRecent] = useState(readRecentLocations);
  const operation = useRef({ id: 0, controller: null });
  const inputRef = useRef(null);
  const headingRef = useRef(null);

  useEffect(
    () => () => {
      operation.current.id += 1;
      operation.current.controller?.abort();
    },
    [],
  );

  useEffect(() => {
    if (
      !view.validation &&
      ["results", "empty", "success", "error"].includes(view.status)
    ) {
      headingRef.current?.focus();
    }
  }, [view.status, view.validation]);

  // A location callback can arrive after the next search starts.
  function beginOperation() {
    operation.current.controller?.abort();
    const controller = new AbortController();
    const id = operation.current.id + 1;
    operation.current = { id, controller };
    return {
      signal: controller.signal,
      isCurrent: () => operation.current.id === id,
    };
  }

  function showError(error, request, retry) {
    if (!request.isCurrent() || error.name === "AbortError") return;
    setView({
      status: "error",
      message: error.message || "Something went wrong. Please try again.",
      retry,
    });
  }

  async function search(value) {
    const request = beginOperation();
    const submittedQuery = value.trim();
    if (submittedQuery.length < 2) {
      setView({
        status: "error",
        validation: true,
        message: "Enter at least two characters to search for a location.",
      });
      inputRef.current?.focus();
      return;
    }
    setView({ status: "searching", query: submittedQuery });
    try {
      const results = await searchLocations(submittedQuery, {
        signal: request.signal,
      });
      if (!request.isCurrent()) return;
      setView({
        status: results.length ? "results" : "empty",
        results,
        query: submittedQuery,
      });
    } catch (error) {
      showError(error, request, () => search(submittedQuery));
    }
  }

  async function loadLocation(location, request = beginOperation()) {
    setView({ status: "weather-loading", location });
    try {
      const forecast = await getWeather(location, { signal: request.signal });
      if (!request.isCurrent()) return;
      setView({ status: "success", location, forecast });
      setRecent((previous) =>
        [location, ...previous.filter((item) => item.id !== location.id)].slice(
          0,
          5,
        ),
      );
    } catch (error) {
      showError(error, request, () => loadLocation(location));
    }
  }

  useEffect(() => {
    saveRecentLocations(recent);
  }, [recent]);
  useEffect(() => {
    saveUnits(units);
  }, [units]);

  function handleCurrentLocation() {
    const request = beginOperation();
    if (!navigator.geolocation) {
      setView({
        status: "error",
        message:
          "Your browser does not support location access. Search for a city instead.",
      });
      return;
    }
    setView({ status: "locating" });
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!request.isCurrent()) return;
        const latitude = Math.round(coords.latitude * 100) / 100;
        const longitude = Math.round(coords.longitude * 100) / 100;
        loadLocation(
          {
            id: `geo:${latitude},${longitude}`,
            name: "Current location",
            region: `${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°`,
            country: "",
            latitude,
            longitude,
          },
          request,
        );
      },
      (error) => {
        if (!request.isCurrent()) return;
        const message =
          error.code === 1
            ? "Location access was denied. Allow location access in your browser settings, or search for a city."
            : error.code === 3
              ? "Finding your location took too long. Try again, or search for a city."
              : "Your location is unavailable. Try again, or search for a city.";
        setView({ status: "error", message, retry: handleCurrentLocation });
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }

  function clearSearch() {
    beginOperation();
    setQuery("");
    setView({ status: "idle" });
    inputRef.current?.focus();
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#forecast">
        Skip to forecast
      </a>
      <header className="app-header">
        <a className="brand" href="./" aria-label="Atmos home">
          <span className="brand-symbol">
            <Icon name="sun" />
          </span>
          <span>
            atmos<span className="brand-period">.</span>
          </span>
        </a>
        <span className="header-note">A clearer view of your day</span>
        <UnitToggle units={units} onChange={setUnits} />
      </header>
      <div className="workspace">
        <aside className="sidebar" aria-label="Find weather">
          <div className="sidebar-intro">
            <p className="eyebrow">NEAR OR FAR</p>
            <h1>
              Find your
              <br /> forecast.
            </h1>
            <p>Your next day, a little clearer.</p>
          </div>
          <SearchBar
            query={query}
            onChange={setQuery}
            onSearch={search}
            onClear={clearSearch}
            inputRef={inputRef}
            invalid={Boolean(view.validation)}
          />
          <div className="search-divider">
            <span>or stay local</span>
          </div>
          <button className="location-button" onClick={handleCurrentLocation}>
            <Icon name="locate" /> Use my location
          </button>
          <p className="location-privacy">
            Location is only requested when you ask.
          </p>
          <RecentLocations
            locations={recent}
            onSelect={loadLocation}
            onClear={() => setRecent([])}
          />
          <div className="sidebar-footnote">
            <Icon name="globe" />
            <p>
              Every place has a forecast.
              <br />
              <strong>Find yours.</strong>
            </p>
          </div>
        </aside>
        <main id="forecast" className="forecast-main" tabIndex={-1}>
          {view.status === "success" ? (
            <>
              <CurrentConditions
                location={view.location}
                forecast={view.forecast}
                units={units}
                headingRef={headingRef}
                onRefresh={() => loadLocation(view.location)}
              />
              <HourlyForecast
                hours={view.forecast.hourly}
                timezone={view.forecast.timezone}
                units={units}
              />
              <DailyForecast
                days={view.forecast.daily}
                timezone={view.forecast.timezone}
                units={units}
              />
            </>
          ) : view.status === "results" ? (
            <LocationResults
              locations={view.results}
              query={view.query}
              onSelect={loadLocation}
              headingRef={headingRef}
            />
          ) : (
            <StatusContent view={view} headingRef={headingRef} />
          )}
        </main>
      </div>
      <footer className="app-footer">
        <p>Made for the everyday. And the days away.</p>
        <p>
          Weather by <a href="https://open-meteo.com/">Open-Meteo</a> · Location
          data by <a href="https://www.geonames.org/">GeoNames</a> ·{" "}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
        </p>
      </footer>
    </div>
  );
}

export default App;
