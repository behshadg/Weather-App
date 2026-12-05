import Icon from "./Icon";
import { formatLocationContext } from "../utils/format";

export default function LocationResults({
  locations,
  query,
  onSelect,
  headingRef,
}) {
  return (
    <section className="results-panel" aria-labelledby="results-title">
      <p className="eyebrow">FIND YOUR PLACE</p>
      <h2 id="results-title" ref={headingRef} tabIndex={-1}>
        Where in the world?
      </h2>
      <p className="section-description">
        {locations.length} {locations.length === 1 ? "match" : "matches"} for “
        {query}”. Select a location to see its forecast.
      </p>
      <ul className="location-results">
        {locations.map((location) => (
          <li key={location.id}>
            <button onClick={() => onSelect(location)}>
              <span className="result-pin">
                <Icon name="pin" />
              </span>
              <span className="result-text">
                <strong>{location.name}</strong>
                <span>{formatLocationContext(location, locations)}</span>
              </span>
              <Icon name="arrow" />
            </button>
          </li>
        ))}
      </ul>
      <p className="results-tip">
        Looking for somewhere else? Add a region or country to your search.
      </p>
    </section>
  );
}
