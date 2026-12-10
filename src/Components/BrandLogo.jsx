export default function BrandLogo({ className = "h-8 w-8" }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="pf-prism-top"
          x1="16"
          y1="14"
          x2="48"
          y2="34"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#d4d4d8" />
        </linearGradient>
        <linearGradient
          id="pf-prism-accent"
          x1="18"
          y1="32"
          x2="46"
          y2="50"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#818cf8" />
          <stop offset="100%" stopColor="#34d399" />
        </linearGradient>
      </defs>

      <rect width="64" height="64" rx="16" fill="#09090b" />
      <rect
        x="1.5"
        y="1.5"
        width="61"
        height="61"
        rx="14.5"
        stroke="#ffffff"
        strokeOpacity="0.14"
        strokeWidth="2"
      />

      {/* Architectural Forge 'P' / Prism Monogram */}
      <path
        d="M20 17H37.5C43.299 17 48 21.701 48 27.5C48 33.299 43.299 38 37.5 38H27V29.5H37C38.381 29.5 39.5 28.381 39.5 27C39.5 25.619 38.381 24.5 37 24.5H20V17Z"
        fill="url(#pf-prism-top)"
      />
      <path
        d="M20 27H28.5V48L20 43.5V27Z"
        fill="url(#pf-prism-accent)"
      />
      <path
        d="M33 43.5H45.5L42 48H33V43.5Z"
        fill="url(#pf-prism-accent)"
        fillOpacity="0.85"
      />
    </svg>
  );
}
