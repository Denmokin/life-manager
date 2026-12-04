// Quiet icons: 24 grid, 2px stroke, round caps. Drawn in the line colour;
// `accent` paints the one part that matters in the needle colour, and is only
// for the icon that marks the single action or live state on a screen.
// Paths come from quiet-design/quiet-icons; anything not in that set is Tabler outline.
import type { ReactNode } from "react";

interface IconProps {
  size?: number;
  accent?: boolean;
  className?: string;
}

function Svg({ size = 24, className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  );
}

const needle = (accent?: boolean) => (accent ? "var(--needle)" : "currentColor");

/** Quiet "speed": a gauge with its needle and hub. Stands for Now. */
export function IconNow(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M6.3,18.7 A8,8 0 1,1 17.7,18.7" />
      <path d="M12,13 L14.6,9.2" stroke={needle(p.accent)} />
      <circle cx="12" cy="13" r="1.4" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function IconPlus(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M12,5 V19 M5,12 H19" />
    </Svg>
  );
}

export function IconList(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M9,7 H20 M9,12 H20 M9,17 H20" />
      <path d="M4,7 H5 M4,12 H5 M4,17 H5" stroke={needle(p.accent)} />
    </Svg>
  );
}

/** Quiet "done": the check is the needle. `draw` sweeps it in once. */
export function IconCheck(p: IconProps & { draw?: boolean }) {
  return (
    <Svg {...p}>
      <path d="M21,12 A9,9 0 1,1 3,12 A9,9 0 0,1 21,12 Z" />
      <path
        d="M8,12.3 L10.8,15 L16,9.5"
        stroke={needle(p.accent)}
        pathLength={1}
        className={p.draw ? "needle-sweep" : undefined}
      />
    </Svg>
  );
}

export function IconChevron(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M9.5,6 L15.5,12 L9.5,18" />
    </Svg>
  );
}

export function IconSettings(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M4,8 H20 M4,16 H20" />
      <circle cx="14" cy="8" r="2.2" fill="currentColor" stroke="none" />
      <circle cx="9" cy="16" r="2.2" fill="currentColor" stroke="none" />
    </Svg>
  );
}

/* ---- Tabler outline, for what the Quiet set does not have ---- */

export function IconMic(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M9 5a3 3 0 0 1 3 -3a3 3 0 0 1 3 3v5a3 3 0 0 1 -3 3a3 3 0 0 1 -3 -3z" />
      <path d="M5 10a7 7 0 0 0 14 0" />
      <path d="M8 21h8" />
      <path d="M12 17v4" />
    </Svg>
  );
}

export function IconRefresh(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4" />
      <path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4" />
    </Svg>
  );
}

export function IconCalendar(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M4 7a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z" />
      <path d="M16 3v4" />
      <path d="M8 3v4" />
      <path d="M4 11h16" />
    </Svg>
  );
}

export function IconX(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M18 6l-12 12" />
      <path d="M6 6l12 12" />
    </Svg>
  );
}
