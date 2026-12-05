# Atmos · Weather, with a little clarity

A responsive weather portfolio built by refactoring the existing React/Vite Weather App. Search for a place, choose the right location, and explore current conditions, the next 24 hourly intervals, and a seven-day forecast.

[Open the live weather app](https://behshadg-weatherapp.netlify.app/)

This is a browser-only application. It uses public Open-Meteo APIs, requires no API key, and has no backend, database, authentication, or global-state library.

## Features

- Submitted city or postal-code searches with explicit location selection, including ambiguous place names.
- Current temperature, feels-like temperature, WMO condition, humidity, wind speed/direction, and current-hour precipitation probability.
- Sunrise/sunset, 24 hourly entries beginning with the current hour, and seven daily forecasts with high/low temperatures and precipitation probabilities.
- Location-aware dates and times using the forecast's IANA timezone, including daylight-saving and fractional-hour offsets.
- Optional browser geolocation with denied, unavailable, unsupported, and timeout feedback. Coordinates are rounded to two decimal places before requesting weather and saving history.
- Metric/imperial switching without another weather request. Preferences and the five most recently successful locations survive refresh.
- Clear loading, no-results, invalid-response, network-failure, and retry states. Clearing or starting another action invalidates prior requests.
- Responsive layouts, semantic forms and headings, keyboard controls, a skip link, visible focus, announced loading/errors, and reduced-motion support.

## Run locally

Use **Node.js 24.15+ LTS** (tested with 24.19.0) and npm. The dependency engines also support Node 22.22.2+ or 26+.

From the repository root, enter the `weather-app/` directory first.

```sh
npm ci
npm run dev
```

Open the Local URL Vite prints, normally `http://localhost:5173`. No `.env` file or API key is needed. An internet connection is required for live weather requests. Geolocation requires a secure context, such as localhost or HTTPS.

```sh
npm run build       # production assets in dist/
npm run preview     # locally serve the production build
npm run lint        # ESLint + React Hooks checks
npm test            # all tests once
npm run test:watch  # interactive Vitest watch mode
```

The generated `dist/` directory can be served by a static host. No server application is required.

## Project structure

```text
public/favicon.svg             Weather app branding
src/
  App.jsx                      State, user actions, request lifecycle, page composition
  App.css                      Responsive component layouts and visual design
  index.css                    Shared tokens, base styles, accessibility helpers
  main.jsx                     Existing React StrictMode entrypoint
  components/
    SearchBar.jsx              Controlled, labeled search form
    LocationResults.jsx        Explicit location choices
    RecentLocations.jsx        Successful location shortcuts and clear control
    UnitToggle.jsx             Accessible Celsius/Fahrenheit preference
    CurrentConditions.jsx      Current weather, location, clock, and sun events
    HourlyForecast.jsx         Keyboard-scrollable 24-hour list
    DailyForecast.jsx          Seven days and comparative temperature ranges
    StatusContent.jsx          Idle, loading, empty, and error content
    Icon.jsx                   Small decorative inline SVG icons
    WeatherIcon.jsx            Condition and day/night icon selection
  services/
    weather.js                 Fetch, cancellation, timeout, validation, normalization
    weather.test.js            API and transformation tests
  utils/
    weatherCodes.js            WMO codes → descriptive condition/icon
    format.js                  Unit conversions and timezone-aware formatting
    storage.js                 Validated, versioned local preferences/history
    *.test.js                  Utility tests
  test/
    setup.js                   Cleanup, DOM matchers, isolated storage/mocks
    fixtures.js                Deterministic provider responses and deferred promises
  App.test.jsx                 User-flow integration and race-condition tests
```

## Data flow

1. Typing changes only the controlled input. Submitting trims and validates the query; fewer than two characters never trigger a request.
2. `searchLocations` calls the official [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api) using `URLSearchParams`. It returns application locations: `{ id, name, region, country, latitude, longitude }`.
3. Selecting a result, recent location, or approved browser position calls `getWeather` against the official [Forecast API](https://open-meteo.com/en/docs).
4. The service requests Celsius, km/h, Unix timestamps, and `timezone=auto`. It validates the response and creates `{ timezone, current, hourly, daily }`. Components never read raw provider fields such as `temperature_2m`.
5. The UI formats that model using the chosen units and the selected location's timezone. Only a successful forecast adds a location to recent history.

Geolocation is requested only after pressing **Use my location**. The forecast API does not reverse-geocode coordinates, so these results are honestly labeled **Current location**, with coordinates rather than an invented city name.

## Architectural decisions

**Local, explicit state.** `App` owns query, current view, units, and recents. A single view object holds the active state and its relevant data; loading and results are derived from that status. No context, reducer, or extra data-fetching library is needed for this scope. Components receive normalized values and callbacks through props.

**Cancellation plus operation identity.** Each action aborts the previous controller and increments a request ID. The ID guards success/error updates, history writes, and geolocation callbacks, because transports and browser callbacks may finish after cancellation. Unmount also aborts and invalidates pending work. Units are a presentation preference and do not cancel or repeat requests.

**Bounded requests.** The service links the caller's signal to its own controller and races the entire fetch/JSON operation against a 15-second deadline. A timeout becomes a retryable error; caller cancellation remains an `AbortError`. Timers/listeners are cleaned up. This also handles a test transport that ignores abort.

**Provider boundary.** `weather.js` is the adapter to replace for another provider. Display models use descriptive fields and consistent nulls for optional values. Invalid required fields, mismatched arrays, invalid timezones, or duplicate location IDs produce an error state instead of a render crash. Unknown future WMO codes have a readable fallback.

**Time and units.** Temperatures and wind stay in canonical Celsius/km/h. Unit conversion happens at display time. Unix seconds and `Intl.DateTimeFormat` avoid interpreting a location's timestamp in the viewer's timezone. Daily timestamps use representative local noon to keep calendar labels correct across DST changes. Identical polar midnight sun-event placeholders become unavailable values. Rain chance comes from the hourly interval containing the current weather timestamp; it is a probability, not measured rainfall.

**Resilient storage.** Versioned keys (`weather.recent.v1`, `weather.units.v1`) contain only preferences and normalized locations, not weather payloads. Stored records are validated, deduplicated, and limited to five. Broken JSON, unsupported preferences, blocked storage, and quota errors do not prevent weather searches. Clearing recents removes saved locations. A refresh intentionally returns to idle with recent shortcuts and units intact, avoiding an automatic location request or stale cached weather.

**Accessible presentation.** Native buttons/forms support Enter and keyboard navigation. Location results and completed forecasts receive heading focus, while validation returns focus to the input. Icons are decorative; condition text remains available to assistive technology even where abbreviated visually. The hourly region is focusable and scrolls independently of the page.

## Tests and verification

Vitest, jsdom, React Testing Library, and user-event provide lightweight unit and user-flow coverage. Tests mock the network at `fetch`, so application integration tests exercise the actual adapter and normalization path. They do not depend on live weather or the host timezone.

Coverage includes WMO mappings; hourly/daily transformations; missing optional data and invalid payloads; DST and fractional offsets; polar sunrise/sunset; units; submit-only and empty searches; ambiguous and absent results; API failures and retry; successful selection; history; storage failures; successful/denied/timed-out geolocation; and stale searches, errors, forecasts, and geolocation callbacks. Fake timers cover stalled fetch/body parsing without real waits.

To check the live data path in a browser, search for a city, choose a result, switch units, and reload the page to check recent locations. Real-device touch behavior and a screen-reader session remain useful manual checks.

## Attribution and API use

Weather data is provided by [Open-Meteo](https://open-meteo.com/), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Location data is based on [GeoNames](https://www.geonames.org/). Attribution appears in the application's footer. Values are normalized, unit-converted, and formatted for display. All visual icons and the idle illustration are inline SVG/CSS in this project.

The public API has usage limits and is offered for non-commercial use; check the current [Open-Meteo terms](https://open-meteo.com/en/terms) before commercial deployment. Forecasts are model estimates and availability is not guaranteed. Requesting weather sends the searched location's coordinates (or rounded browser coordinates) to Open-Meteo. Saved locations remain in this browser's local storage.

## Security and known limitations

- Atmos uses keyless Open-Meteo requests. Earlier commits contain a legacy OpenWeather credential. If it is still active, revoke it in the OpenWeather account.
- No secret or key is needed in the frontend. `.env*` files are ignored defensively; values bundled into a browser application are public, including Vite `VITE_*` values.
- Compatible dependency fixes updated Vite and transitive build/lint packages. The production dependency audit reports zero vulnerabilities. The full audit still reports six moderate findings through ESLint's transitive `minimatch` dependency, with no compatible automatic fix reported. These are development tooling findings; reassess when upstream releases a fix rather than forcing an incompatible override.
- No offline forecast cache, background polling, automatic reload, alerts, air quality, or reverse geocoding. Forecasts update on user request. The clock updates while the weather view is open.
- Missing precipitation probabilities or polar sun events display **Unavailable**. Required data failures deliberately show retryable errors instead of partial, misleading forecasts.
- Searches return up to eight provider-ranked matches and depend on Open-Meteo's location coverage. Search allows city/postal-code names; it does not parse arbitrary street addresses.
- Geolocation permission prompts differ by browser and operating system. Browser positions are rounded to roughly kilometer-scale coordinates, which can reduce local precision.
- Local storage is browser-specific, can be cleared, and does not synchronize across devices.

## Intentionally postponed

Offline caching/PWA support, favorite-location management beyond recents, charts with richer forecast inspection, localization, custom unit combinations, shareable location URLs, and automated cross-browser end-to-end runs could be useful next steps. Authentication, databases, a backend, and AI features are outside this project's scope.

## Learning guide

Five concepts to be ready to explain:

1. **Controlled components and native form submission:** why typing updates input state while submission initiates side effects.
2. **State ownership and composition:** why application state lives in `App`, and how display components stay independent of provider details.
3. **Promises, cancellation, and stale closures:** why aborting a request is paired with an operation-ID check, and why geolocation needs the same guard.
4. **Pure transformations and derived display values:** how validation/normalization produce a stable model and units are derived without duplicated state.
5. **Effects, refs, and cleanup:** why request identities use refs, persistence and clock synchronization use effects, and timers/listeners require cleanup.

Start by tracing `SearchBar → App.search → searchLocations → LocationResults → App.loadLocation → getWeather → CurrentConditions`. Then study `normalizeForecast`, the race tests using deferred promises, `storage.js`, and the timezone/unit tests. Be able to explain what happens when the user searches again before the first response arrives, clears while loading, denies location access, or refreshes with corrupted saved data.

## Refactor inventory

Modified:

- Root configuration/documentation: `.gitignore`, `README.md`, `eslint.config.js`, `index.html`, `package.json`, `package-lock.json`, `vite.config.js`.
- Existing application files: `src/App.jsx`, `src/App.css`, `src/index.css`, `src/components/SearchBar.jsx`. `src/main.jsx` retains its StrictMode/bootstrap behavior and only received consistent formatting.

Added:

- `public/favicon.svg`.
- `src/components/CurrentConditions.jsx`, `DailyForecast.jsx`, `HourlyForecast.jsx`, `Icon.jsx`, `LocationResults.jsx`, `RecentLocations.jsx`, `StatusContent.jsx`, `UnitToggle.jsx`, `WeatherIcon.jsx`.
- `src/services/weather.js`, `src/services/weather.test.js`.
- `src/utils/format.js`, `format.test.js`, `storage.js`, `storage.test.js`, `weatherCodes.js`, `weatherCodes.test.js`.
- `src/App.test.jsx`, `src/test/setup.js`, `src/test/fixtures.js`.

Removed: `src/components/WeatherCard.jsx`, `src/assets/react.svg`, `public/vite.svg`.

Final automated checks for this refactor: production build and ESLint passed; 67 tests passed across five files. The current source credential-pattern scan found no matches. Production `npm audit --omit=dev` passed; the full audit's remaining development-tooling findings are described above. Browser checks covered live search/selection, no results, units, recent-location recovery, focus/keyboard scrolling, and 320px through desktop layouts. The checked console contained no warnings or errors.
