import Icon from "./Icon";

function SkyIllustration() {
  return (
    <div className="sky-illustration" aria-hidden="true">
      <div className="sky-orbit sky-orbit-one" />
      <div className="sky-orbit sky-orbit-two" />
      <div className="sky-sun" />
      <svg viewBox="0 0 360 200" className="sky-landscape" fill="none">
        <path
          d="M0 168c70-47 107-75 180-35s117 14 180-20v87H0Z"
          fill="#c1d3dd"
        />
        <path d="M0 181c85-3 111-59 205-31s106 4 155-7v57H0Z" fill="#9cb8ca" />
        <path d="M0 195c66-35 126-1 199-7s119-34 161-19v31H0Z" fill="#658eab" />
        <path
          d="M81 77h62a16 16 0 0 0 1-32 23 23 0 0 0-44-5 19 19 0 0 0-19 37Z"
          fill="#fff"
        />
      </svg>
      <span className="sky-coordinate">A NEW PERSPECTIVE, EVERY DAY</span>
    </div>
  );
}

export default function StatusContent({ view, headingRef }) {
  if (view.status === "idle") {
    return (
      <section className="idle-panel" aria-labelledby="idle-title">
        <p className="eyebrow">YOUR WORLD, AT A GLANCE</p>
        <h2 id="idle-title">
          A little clarity
          <br />
          for your day.
        </h2>
        <p>
          From your morning commute to your next escape.
          <br className="desktop-break" /> Find the forecast for wherever life
          takes you.
        </p>
        <SkyIllustration />
        <div className="idle-features">
          <span>
            <Icon name="sun" /> Current conditions
          </span>
          <span>
            <Icon name="clock" /> Hour by hour
          </span>
          <span>
            <Icon name="globe" /> A week ahead
          </span>
        </div>
        <p className="idle-instruction">
          Search for a place or use your current location to begin.
        </p>
      </section>
    );
  }
  if (["searching", "weather-loading", "locating"].includes(view.status)) {
    const title =
      view.status === "searching"
        ? "Finding your place…"
        : view.status === "locating"
          ? "Finding your location…"
          : `Gathering weather for ${view.location.name}…`;
    return (
      <section className="status-panel" role="status">
        <span className="loading-orbit" aria-hidden="true" />
        <h2>{title}</h2>
        <p>
          {view.status === "locating"
            ? "Your browser may ask for permission to continue."
            : "A clearer view is on its way."}
        </p>
      </section>
    );
  }
  if (view.status === "empty") {
    return (
      <section className="status-panel" aria-labelledby="empty-title">
        <span className="status-icon">
          <Icon name="search" />
        </span>
        <p className="eyebrow">LET’S LOOK AGAIN</p>
        <h2 id="empty-title" tabIndex={-1} ref={headingRef}>
          No locations found
        </h2>
        <p>
          We couldn’t find a match for “{view.query}”.
          <br />
          Check the spelling, or try a nearby city or postal code.
        </p>
      </section>
    );
  }
  return (
    <section className="status-panel error-panel" role="alert">
      <span className="status-icon">
        <Icon name="cloud" />
      </span>
      <p className="eyebrow">A CHANGE IN THE FORECAST</p>
      <h2 tabIndex={-1} ref={headingRef}>
        Let’s try that again
      </h2>
      <p id="status-message">{view.message}</p>
      {view.retry && (
        <button className="primary-button" onClick={view.retry}>
          <Icon name="refresh" /> Try again
        </button>
      )}
    </section>
  );
}
