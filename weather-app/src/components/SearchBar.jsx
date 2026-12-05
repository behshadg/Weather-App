import Icon from "./Icon";

export default function SearchBar({
  query,
  onChange,
  onSearch,
  onClear,
  inputRef,
  invalid,
}) {
  return (
    <form
      className="search-form"
      aria-label="Location search"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(query);
      }}
    >
      <label htmlFor="location-search">Search for a location</label>
      <div className="search-input-wrap">
        <Icon name="search" />
        <input
          id="location-search"
          ref={inputRef}
          type="search"
          placeholder="City or postal code"
          autoComplete="off"
          maxLength={100}
          value={query}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={invalid}
          aria-describedby={
            invalid ? "search-hint status-message" : "search-hint"
          }
        />
      </div>
      <p id="search-hint" className="field-hint">
        Try “Portland” or “Paris, France”.
      </p>
      <div className="search-actions">
        <button className="primary-button" type="submit">
          Search <Icon name="arrow" />
        </button>
        <button className="clear-button" type="button" onClick={onClear}>
          Clear search
        </button>
      </div>
    </form>
  );
}
