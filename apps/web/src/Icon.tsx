import type { ReactNode } from "react";

export const glyphs = {
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  back: <path d="M20 12H5m6-6-6 6 6 6" />,
  cards: (
    <>
      <path d="m5 6 12-3 2 6" />
      <rect x="5" y="8" width="15" height="12" rx="2" />
      <path d="M9 12h6" />
    </>
  ),
  path: (
    <>
      <circle cx="6" cy="18" r="2" />
      <circle cx="18" cy="5" r="2" />
      <path d="M6 16v-3a3 3 0 0 1 3-3h6a3 3 0 0 0 3-3" />
    </>
  ),
  flame: (
    <path d="M13 3c1 5 6 7 6 12a7 7 0 0 1-14 0c0-3 2-6 4-8 0 3 1 4 2 5 2-3 2-6 2-9Z" />
  ),
  timer: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 7v6h4" />
    </>
  ),
  check: <path d="m4 12 5 5 11-11" />,
  sound: (
    <>
      <path d="M4 9h4l5-4v14l-5-4H4zm12 0a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12" />
    </>
  ),
  pause: <path d="M9 5v14m6-14v14" />,
  stop: <rect x="5" y="5" width="14" height="14" rx="1" />,
  close: <path d="m6 6 12 12M6 18 18 6" />,
};
export function Glyph({ icon }: { icon: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      className="glyph"
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icon}
    </svg>
  );
}
