export function BrandMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <circle cx="20" cy="20" r="20" fill="#E3ECDF" />
      <circle cx="29" cy="12" r="4.5" fill="#E2AE55" />
      <path d="M20 31v-10" stroke="#4A6847" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <path
        d="M20 22c0-4.6-3.4-7.4-8.4-7.4 0 4.6 3.4 7.4 8.4 7.4z"
        fill="#7E9C7A"
        stroke="#4A6847"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M20 19.5c0-5 3.3-8.2 8-8.2 0 5-3.3 8.2-8 8.2z"
        fill="#A9C2A4"
        stroke="#4A6847"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}
