const paths = {
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
    </>
  ),
  moon: <path d="M20 15.5A8.5 8.5 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5Z" />,
  cloud: (
    <path d="M6.5 19h11a4.5 4.5 0 0 0 .4-9A6 6 0 0 0 6.3 8a5.5 5.5 0 0 0 .2 11Z" />
  ),
  "cloud-sun": (
    <>
      <circle cx="8" cy="8" r="3.5" />
      <path d="M8 1v1M1 8h1m1-5 1 1m9-1-1 1m-1 16h7a4 4 0 0 0 .3-8 5 5 0 0 0-9.5-1.2A4.6 4.6 0 0 0 11 20Z" />
    </>
  ),
  "cloud-moon": (
    <>
      <path d="M10 2a5 5 0 1 0 0 10A6 6 0 0 1 10 2ZM11 20h7a4 4 0 0 0 .3-8 5 5 0 0 0-9.5-1.2A4.6 4.6 0 0 0 11 20Z" />
    </>
  ),
  fog: (
    <>
      <path d="M4 12a4 4 0 0 1 2-7 6 6 0 0 1 11 2 4 4 0 0 1 3 5M3 16h18M5 20h14" />
    </>
  ),
  rain: (
    <>
      <path d="M5 14a4.5 4.5 0 0 1 1-9A6 6 0 0 1 17.5 7a4 4 0 0 1 2 7M7 17l-1 3m6-3-1 3m6-3-1 3" />
    </>
  ),
  snow: (
    <>
      <path d="M5 13a4.5 4.5 0 0 1 1-8A6 6 0 0 1 17.5 7a4 4 0 0 1 2 6M6 18h.01M12 20h.01M18 18h.01" />
    </>
  ),
  storm: (
    <>
      <path d="M5 14a4.5 4.5 0 0 1 1-9A6 6 0 0 1 17.5 7a4 4 0 0 1 2 7M13 13l-4 5h4l-2 5" />
    </>
  ),
  unknown: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1.5.8-1.5 1.5-1.5 2M12 17h.01" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  locate: (
    <>
      <circle cx="12" cy="12" r="7" />
      <circle cx="12" cy="12" r="2" />
      <path d="M12 2v3m0 14v3M2 12h3m14 0h3" />
    </>
  ),
  pin: (
    <>
      <path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" />
      <circle cx="12" cy="10" r="2" />
    </>
  ),
  arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
  wind: (
    <>
      <path d="M3 8h12a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h6a3 3 0 1 1-3 3" />
    </>
  ),
  drop: <path d="M12 3S5 10 5 14a7 7 0 0 0 14 0c0-4-7-11-7-11Z" />,
  sunrise: (
    <>
      <path d="M3 17h18M6 17a6 6 0 0 1 12 0M12 2v6m-3-3 3-3 3 3M3 11l2 1m14 0 2-1M4 21h16" />
    </>
  ),
  sunset: (
    <>
      <path d="M3 17h18M6 17a6 6 0 0 1 12 0M12 2v6M9 5l3 3 3-3M3 11l2 1m14 0 2-1M4 21h16" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <ellipse cx="12" cy="12" rx="4" ry="9" />
      <path d="M3 12h18" />
    </>
  ),
  refresh: <path d="M20 8a8 8 0 1 0 .3 7M20 3v5h-5" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
};

export default function Icon({ name, className = "" }) {
  return (
    <svg
      className={`icon ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name] || paths.unknown}
    </svg>
  );
}
