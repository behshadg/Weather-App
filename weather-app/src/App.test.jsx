import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import App from "./App";
import {
  berlin,
  deferred,
  jsonResponse,
  makeForecastResponse,
  normalizedBerlin,
  paris,
} from "./test/fixtures";

async function submitSearch(user, query) {
  const input = screen.getByLabelText("Search for a location");
  await user.clear(input);
  await user.type(input, query);
  await user.click(screen.getByRole("button", { name: "Search", exact: true }));
}

function mockSuccessfulSearch() {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(jsonResponse({ results: [berlin] }))
    .mockResolvedValueOnce(jsonResponse(makeForecastResponse()));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

async function selectBerlin(user) {
  await submitSearch(user, "Berlin");
  await user.click(
    await screen.findByRole("button", { name: /Berlin.*Germany/ }),
  );
  await screen.findByRole("heading", { name: "Berlin", exact: true });
}

describe("weather application", () => {
  it("starts idle and searches only when the form is submitted", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ results: [berlin, paris] }));
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    expect(fetchMock).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText("Search for a location"), "Berlin");
    expect(fetchMock).not.toHaveBeenCalled();
    await user.keyboard("{Enter}");
    expect(
      await screen.findByRole("button", { name: /Berlin.*Germany/ }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: /Paris.*France/ })).toBeVisible();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("prevents empty searches and provides an accessible explanation", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);
    expect(screen.getByRole("form", { name: "Location search" })).toBeVisible();
    await user.click(
      screen.getByRole("button", { name: "Search", exact: true }),
    );
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(
      /enter|characters|location/i,
    );
    const input = screen.getByLabelText("Search for a location");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription(/Enter at least two characters/);
    expect(input).toHaveFocus();
  });

  it("shows a useful no-results state", async () => {
    const user = userEvent.setup();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({})));
    render(<App />);
    await submitSearch(user, "Notarealplace");
    expect(await screen.findByText(/No locations found/i)).toBeVisible();
  });

  it("reports a network failure and retries the submitted search", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(jsonResponse({ results: [berlin] }));
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);
    await submitSearch(user, "Berlin");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /network|connect|reach/i,
    );
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(
      await screen.findByRole("button", { name: /Berlin.*Germany/ }),
    ).toBeVisible();
  });

  it("selects a location, displays current and forecast data, and saves only successful locations", async () => {
    const user = userEvent.setup();
    const fetchMock = mockSuccessfulSearch();
    render(<App />);
    await selectBerlin(user);

    const current = screen.getByRole("region", { name: "Current conditions" });
    expect(within(current).getByText("65%")).toBeVisible();
    expect(
      screen.getByRole("heading", { name: /Next 24 hours/i }),
    ).toBeVisible();
    expect(screen.getByRole("heading", { name: "A week ahead" })).toBeVisible();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(
      JSON.parse(localStorage.getItem("weather.recent.v1"))[0],
    ).toMatchObject({ name: "Berlin", latitude: berlin.latitude });
  });

  it("distinguishes matching location labels and requests the selected coordinates", async () => {
    const user = userEvent.setup();
    const firstBerlin = { ...berlin, longitude: 13.4 };
    const secondBerlin = { ...berlin, id: 42, latitude: 52.8, longitude: 13.8 };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({ results: [firstBerlin, secondBerlin] }),
      )
      .mockResolvedValueOnce(jsonResponse(makeForecastResponse()));
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);
    await submitSearch(user, "Berlin");

    const results = await screen.findAllByRole("button", {
      name: /Berlin.*Germany/,
    });
    expect(results).toHaveLength(2);
    expect(
      screen.getByRole("button", { name: /Berlin.*52\.52°.*13\.40°/ }),
    ).toBeVisible();
    const desiredLocation = screen.getByRole("button", {
      name: /Berlin.*52\.80°.*13\.80°/,
    });
    expect(desiredLocation).toBeVisible();
    await user.click(desiredLocation);
    expect(
      await screen.findByRole("heading", { name: "Berlin", exact: true }),
    ).toBeVisible();

    const forecastUrl = new URL(fetchMock.mock.calls[1][0]);
    expect(Number(forecastUrl.searchParams.get("latitude"))).toBe(
      secondBerlin.latitude,
    );
    expect(Number(forecastUrl.searchParams.get("longitude"))).toBe(
      secondBerlin.longitude,
    );
  });

  it("switches units locally without another network request and remembers the preference", async () => {
    const user = userEvent.setup();
    const fetchMock = mockSuccessfulSearch();
    render(<App />);
    await selectBerlin(user);
    await user.click(
      screen.getByRole("button", { name: "Fahrenheit", exact: true }),
    );
    const current = screen.getByRole("region", { name: "Current conditions" });
    expect(within(current).getByText("68°")).toBeVisible();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(
      screen.getByRole("button", { name: "Fahrenheit", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(localStorage.getItem("weather.units.v1")).toContain("imperial");
  });

  it("restores recent locations after refresh and lets the user select them", async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      "weather.recent.v1",
      JSON.stringify([normalizedBerlin]),
    );
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse(makeForecastResponse()));
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);
    expect(fetchMock).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: /Berlin.*Germany/ }));
    expect(
      await screen.findByRole("heading", { name: "Berlin", exact: true }),
    ).toBeVisible();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await user.click(
      screen.getByRole("button", { name: "Clear recent locations" }),
    );
    expect(localStorage.getItem("weather.recent.v1")).toBe("[]");
  });

  it("reports an invalid weather response without saving a failed location", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(jsonResponse({ results: [berlin] }))
        .mockResolvedValueOnce(jsonResponse({ current: {} })),
    );
    render(<App />);
    await submitSearch(user, "Berlin");
    await user.click(
      await screen.findByRole("button", { name: /Berlin.*Germany/ }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(/invalid/i);
    expect(JSON.parse(localStorage.getItem("weather.recent.v1"))).toEqual([]);
    expect(screen.getByRole("button", { name: "Try again" })).toBeVisible();
  });

  it("retries the selected location after a weather API failure", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ results: [berlin] }))
      .mockResolvedValueOnce(jsonResponse({}, 503))
      .mockResolvedValueOnce(jsonResponse(makeForecastResponse()));
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);
    await submitSearch(user, "Berlin");
    await user.click(
      await screen.findByRole("button", { name: /Berlin.*Germany/ }),
    );
    expect(await screen.findByRole("alert")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(
      await screen.findByRole("heading", { name: "Berlin", exact: true }),
    ).toBeVisible();
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(new URL(fetchMock.mock.calls[2][0]).origin).toBe(
      "https://api.open-meteo.com",
    );
  });

  it("loads weather for the browser location without a city search", async () => {
    const descriptor = Object.getOwnPropertyDescriptor(
      navigator,
      "geolocation",
    );
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: vi.fn((success) =>
          success({
            coords: { latitude: berlin.latitude, longitude: berlin.longitude },
          }),
        ),
      },
    });
    try {
      const user = userEvent.setup();
      const fetchMock = vi
        .fn()
        .mockResolvedValue(jsonResponse(makeForecastResponse()));
      vi.stubGlobal("fetch", fetchMock);
      render(<App />);
      await user.click(
        screen.getByRole("button", { name: "Use my location", exact: true }),
      );
      expect(
        await screen.findByRole("heading", {
          name: "Current location",
          exact: true,
        }),
      ).toBeVisible();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const url = new URL(fetchMock.mock.calls[0][0]);
      expect(url.origin).toBe("https://api.open-meteo.com");
      expect(Number(url.searchParams.get("latitude"))).toBeCloseTo(
        berlin.latitude,
        1,
      );
      expect(Number(url.searchParams.get("longitude"))).toBeCloseTo(
        berlin.longitude,
        1,
      );
    } finally {
      if (descriptor)
        Object.defineProperty(navigator, "geolocation", descriptor);
      else delete navigator.geolocation;
    }
  });

  it.each([
    [1, /denied|permission/i],
    [3, /too long|timed out/i],
  ])(
    "handles geolocation error %i with a clear explanation",
    async (code, message) => {
      const descriptor = Object.getOwnPropertyDescriptor(
        navigator,
        "geolocation",
      );
      Object.defineProperty(navigator, "geolocation", {
        configurable: true,
        value: {
          getCurrentPosition: vi.fn((success, error) => error({ code })),
        },
      });
      try {
        const user = userEvent.setup();
        const fetchMock = vi.fn();
        vi.stubGlobal("fetch", fetchMock);
        render(<App />);
        await user.click(
          screen.getByRole("button", { name: "Use my location", exact: true }),
        );
        expect(await screen.findByRole("alert")).toHaveTextContent(message);
        expect(fetchMock).not.toHaveBeenCalled();
      } finally {
        if (descriptor)
          Object.defineProperty(navigator, "geolocation", descriptor);
        else delete navigator.geolocation;
      }
    },
  );
});

describe("latest-request behavior", () => {
  it("ignores a delayed geolocation callback after a newer search", async () => {
    let reportPosition;
    const descriptor = Object.getOwnPropertyDescriptor(
      navigator,
      "geolocation",
    );
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: vi.fn((success) => {
          reportPosition = success;
        }),
      },
    });
    try {
      const user = userEvent.setup();
      const fetchMock = vi
        .fn()
        .mockResolvedValue(jsonResponse({ results: [paris] }));
      vi.stubGlobal("fetch", fetchMock);
      render(<App />);
      await user.click(
        screen.getByRole("button", { name: "Use my location", exact: true }),
      );
      await submitSearch(user, "Paris");
      expect(
        await screen.findByRole("button", { name: /Paris.*France/ }),
      ).toBeVisible();
      await act(async () =>
        reportPosition({
          coords: { latitude: berlin.latitude, longitude: berlin.longitude },
        }),
      );
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(
        screen.getByRole("button", { name: /Paris.*France/ }),
      ).toBeVisible();
    } finally {
      if (descriptor)
        Object.defineProperty(navigator, "geolocation", descriptor);
      else delete navigator.geolocation;
    }
  });

  it("ignores an old search response even when the transport ignores abort", async () => {
    const user = userEvent.setup();
    const oldSearch = deferred();
    const fetchMock = vi
      .fn()
      .mockReturnValueOnce(oldSearch.promise)
      .mockResolvedValueOnce(jsonResponse({ results: [paris] }));
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);
    await submitSearch(user, "Berlin");
    const oldSignal = fetchMock.mock.calls[0][1].signal;
    await submitSearch(user, "Paris");
    expect(
      await screen.findByRole("button", { name: /Paris.*France/ }),
    ).toBeVisible();
    expect(oldSignal.aborted).toBe(true);
    await act(async () =>
      oldSearch.resolve(jsonResponse({ results: [berlin] })),
    );
    expect(
      screen.queryByRole("button", { name: /Berlin.*Germany/ }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Paris.*France/ })).toBeVisible();
  });

  it("prevents an old weather result from replacing the newer selected location", async () => {
    const user = userEvent.setup();
    const oldWeather = deferred();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ results: [berlin] }))
      .mockReturnValueOnce(oldWeather.promise)
      .mockResolvedValueOnce(jsonResponse({ results: [paris] }))
      .mockResolvedValueOnce(jsonResponse(makeForecastResponse()));
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);
    await submitSearch(user, "Berlin");
    await user.click(
      await screen.findByRole("button", { name: /Berlin.*Germany/ }),
    );
    await submitSearch(user, "Paris");
    await user.click(
      await screen.findByRole("button", { name: /Paris.*France/ }),
    );
    expect(
      await screen.findByRole("heading", { name: "Paris", exact: true }),
    ).toBeVisible();
    expect(fetchMock.mock.calls[1][1].signal.aborted).toBe(true);
    await act(async () =>
      oldWeather.resolve(jsonResponse(makeForecastResponse())),
    );
    expect(
      screen.queryByRole("heading", { name: "Berlin", exact: true }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Paris", exact: true }),
    ).toBeVisible();
    expect(
      JSON.parse(localStorage.getItem("weather.recent.v1")).map(
        (location) => location.name,
      ),
    ).toEqual(["Paris"]);
  });

  it("ignores an older network error after a newer search succeeds", async () => {
    const user = userEvent.setup();
    const oldSearch = deferred();
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockReturnValueOnce(oldSearch.promise)
        .mockResolvedValueOnce(jsonResponse({ results: [paris] })),
    );
    render(<App />);
    await submitSearch(user, "Berlin");
    await submitSearch(user, "Paris");
    expect(
      await screen.findByRole("button", { name: /Paris.*France/ }),
    ).toBeVisible();
    await act(async () => oldSearch.reject(new TypeError("Failed to fetch")));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Paris.*France/ })).toBeVisible();
  });

  it.each(["response", "AbortError"])(
    "keeps Clear effective when a pending request finishes afterwards (%s)",
    async (completion) => {
      const user = userEvent.setup();
      const pending = deferred();
      const fetchMock = vi.fn().mockReturnValue(pending.promise);
      vi.stubGlobal("fetch", fetchMock);
      render(<App />);
      await submitSearch(user, "Berlin");
      await user.click(
        screen.getByRole("button", { name: "Clear search", exact: true }),
      );
      expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(true);
      await act(async () => {
        if (completion === "AbortError")
          pending.reject(new DOMException("Aborted", "AbortError"));
        else pending.resolve(jsonResponse({ results: [berlin] }));
      });
      await waitFor(() =>
        expect(screen.getByLabelText("Search for a location")).toHaveValue(""),
      );
      expect(
        screen.queryByRole("button", { name: /Berlin.*Germany/ }),
      ).not.toBeInTheDocument();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    },
  );
});
