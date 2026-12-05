export default function UnitToggle({ units, onChange }) {
  return (
    <div className="unit-toggle" role="group" aria-label="Temperature units">
      <button
        aria-label="Celsius"
        aria-pressed={units === "metric"}
        onClick={() => onChange("metric")}
      >
        °C
      </button>
      <button
        aria-label="Fahrenheit"
        aria-pressed={units === "imperial"}
        onClick={() => onChange("imperial")}
      >
        °F
      </button>
    </div>
  );
}
