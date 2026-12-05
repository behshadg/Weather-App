import Icon from "./Icon";
import { formatLocationContext } from "../utils/format";

export default function RecentLocations({ locations, onSelect, onClear }) {
  return (
    <section className="recent-locations" aria-labelledby="recent-title">
      <div className="recent-heading">
        <h2 id="recent-title">Recent locations</h2>
        {locations.length > 0 && (
          <button
            className="text-button"
            onClick={onClear}
            aria-label="Clear recent locations"
          >
            Clear
          </button>
        )}
      </div>
      {locations.length ? (
        <ul>
          {locations.map((location) => (
            <li key={location.id}>
              <button onClick={() => onSelect(location)}>
                <Icon name="clock" />
                <span>
                  <strong>{location.name}</strong>
                  <small>{formatLocationContext(location, locations)}</small>
                </span>
                <Icon name="arrow" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="recent-empty">
          Your places will appear here after you check their weather.
        </p>
      )}
    </section>
  );
}
