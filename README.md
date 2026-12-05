# Atmos Weather App

Search for a city or use your current location to see current conditions, the next 24 hours, and a seven-day forecast. Atmos runs in the browser with React, Vite, and Open-Meteo. It remembers recent locations and lets you switch between metric and imperial units.

[Open the live weather app](https://behshadg-weatherapp.netlify.app/)

## Explore the code

- [React application](weather-app/src/App.jsx)
- [Weather requests and forecast data](weather-app/src/services/weather.js)
- [Tests for search, location selection, and request cancellation](weather-app/src/App.test.jsx)
- [Project guide, architecture, and API attribution](weather-app/README.md)

## Run locally

From the repository root, use Node.js 24.15 or later in the 24.x LTS line and run the following commands.

```sh
cd weather-app
npm ci
npm run dev
```

In the same directory, run `npm test` for the test suite, `npm run lint` for ESLint, and `npm run build` for the production build.
