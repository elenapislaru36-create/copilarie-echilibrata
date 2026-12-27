import type { ReactElement } from "react";

/** Set mic de pictograme SVG (stroke), fără dependențe externe. */
const paths = {
  sprout: (
    <>
      <path d="M12 21v-8" />
      <path d="M12 13c0-4-3-6.5-7.5-6.5 0 4 3 6.5 7.5 6.5z" />
      <path d="M12 11c0-4.5 3-7.5 7.5-7.5 0 4.5-3 7.5-7.5 7.5z" />
    </>
  ),
  apple: (
    <>
      <path d="M12 7.5c-1.6-1.2-3.6-1.5-5.2-.4C4.4 8.7 4 12 5.5 15.4c1.2 2.8 3.3 5.1 5 5.1.6 0 1-.3 1.5-.3s.9.3 1.5.3c1.7 0 3.8-2.3 5-5.1 1.5-3.4 1.1-6.7-1.3-8.3-1.6-1.1-3.6-.8-5.2.4z" />
      <path d="M12 7.5c0-2 .9-3.6 3-4.5" />
    </>
  ),
  book: (
    <>
      <path d="M2.5 5.5c3-1.5 6.5-1.5 9.5.8 3-2.3 6.5-2.3 9.5-.8v13.5c-3-1.5-6.5-1.5-9.5.8-3-2.3-6.5-2.3-9.5-.8z" />
      <path d="M12 6.3v13.5" />
    </>
  ),
  screen: (
    <>
      <rect x="3" y="4" width="18" height="12" rx="2.5" />
      <path d="M8.5 20h7M12 16v4" />
    </>
  ),
  moon: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
    </>
  ),
  activity: <path d="M3 12h4l3-7.5 4 15 3-7.5h4" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.2 2" />
    </>
  ),
  check: <path d="M5 12.5 9.5 17 19 7.5" />,
  heart: <path d="M12 20s-7.2-4.4-9.1-9A4.6 4.6 0 0 1 12 7.6 4.6 4.6 0 0 1 21.1 11c-1.9 4.6-9.1 9-9.1 9z" />,
  sparkle: (
    <>
      <path d="M11 3.5 12.7 8.3 17.5 10l-4.8 1.7L11 16.5l-1.7-4.8L4.5 10l4.8-1.7z" />
      <path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" />
    </>
  ),
  route: (
    <>
      <circle cx="5.5" cy="18.5" r="2" />
      <circle cx="18.5" cy="5.5" r="2" />
      <path d="M7.5 18.5H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7.5" />
    </>
  ),
  feather: (
    <>
      <path d="M20 4C13.5 4 7.5 8 6.8 17L4 20" />
      <path d="M20 4c0 7-4.2 12.2-11.2 13" />
      <path d="M8.5 14.5H14" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M16.2 14.6c2.6.1 4.6 1.9 5.3 4.9" />
    </>
  ),
  scale: (
    <>
      <path d="M12 3.5v17M7 20.5h10M5 7h14" />
      <path d="M5 7 2.5 13a3 3 0 0 0 5 0zM19 7l-2.5 6a3 3 0 0 0 5 0z" />
    </>
  ),
  arrowRight: <path d="M5 12h14M13 6l6 6-6 6" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  mic: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M9 21h6" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6 6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  refresh: (
    <>
      <path d="M20 11a8 8 0 0 0-14.3-4.9L4 8" />
      <path d="M4 4v4h4" />
      <path d="M4 13a8 8 0 0 0 14.3 4.9L20 16" />
      <path d="M20 20v-4h-4" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5M12 7.8v.2" />
    </>
  ),
} satisfies Record<string, ReactElement>;

export type IconName = keyof typeof paths;

export function Icon({
  name,
  size = 24,
  className,
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {paths[name]}
    </svg>
  );
}
