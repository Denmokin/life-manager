import { useRef, useState, type ReactNode } from "react";
import type { Item, Kind } from "../shared/types.ts";

export const KIND_LABEL: Record<Kind, string> = {
  task: "Task",
  people: "People",
  hobby: "Hobby",
  rest: "Rest",
  someday: "Someday",
};

export function KindChip({ kind }: { kind: Kind }) {
  return <span className="q-chip is-plain">{KIND_LABEL[kind]}</span>;
}

export function minutesLabel(m: number): string {
  if (m < 60) return `~${m} min`;
  const h = m / 60;
  return `~${Number.isInteger(h) ? h : h.toFixed(1)} h`;
}

export function dueLabel(due: string | null): string | null {
  if (!due) return null;
  const d = new Date(due + "T00:00:00");
  return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

export function metaLine(it: Item): string {
  return [minutesLabel(it.minutes), it.person, dueLabel(it.due)].filter(Boolean).join(" · ");
}

/** Screen header: a title (or the wordmark) on the left, a status on the right. */
export function Top({ title, right }: { title: ReactNode; right?: ReactNode }) {
  return (
    <header className="top">
      {title}
      {right}
    </header>
  );
}

export function Wordmark() {
  return (
    <span className="wordmark" aria-label="Quiet Brain">
      quiet <b>brain</b>
    </span>
  );
}

const HOLD_MS = 900;

/** For actions that must not fire by accident: press and hold until the fill completes. */
export function HoldButton({ onConfirm, children }: { onConfirm: () => void; children: ReactNode }) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const start = () => {
    if (timer.current) return;
    setHolding(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setHolding(false);
      onConfirm();
    }, HOLD_MS);
  };
  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  };
  const isKey = (key: string) => key === "Enter" || key === " ";

  return (
    <button
      type="button"
      className={`q-btn hold ${holding ? "is-holding" : ""}`}
      onPointerDown={start}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onKeyDown={(e) => isKey(e.key) && !e.repeat && start()}
      onKeyUp={(e) => isKey(e.key) && cancel()}
      onBlur={cancel}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span>{children}</span>
    </button>
  );
}
