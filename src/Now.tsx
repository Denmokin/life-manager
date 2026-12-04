import { useEffect, useState } from "react";
import type { Energy, Item } from "../shared/types.ts";
import { isToday, pick } from "./picker.ts";
import { API, apiHeaders, applyServerItem, complete, setEnergy, update, useStore } from "./store.ts";
import { KindChip, metaLine, minutesLabel, Top, Wordmark } from "./bits.tsx";
import { IconCalendar, IconCheck, IconRefresh, IconX } from "./icons.tsx";

const ENERGY_STALE_MS = 4 * 3600_000;
const ENERGY_WORD: Record<Energy, string> = { low: "low", medium: "okay", high: "good" };

const CHEERS = ["Done. That counts.", "Done. One less thing in your head.", "Done. Breathe.", "Done. That is real progress."];

type Tone = "info" | "success";

function tomorrowMorning(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(6, 0, 0, 0);
  return d.toISOString();
}

export function Now({ goDump }: { goDump: () => void }) {
  const { items, energy, sync } = useStore();
  const [askEnergy, setAskEnergy] = useState(false);
  const [celebrate, setCelebrate] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [breaking, setBreaking] = useState(false);
  const [note, setNote] = useState<{ text: string; tone: Tone } | null>(null);

  // Re-render every minute so snoozed items come back on their own.
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 60_000);
    return () => clearInterval(t);
  }, []);

  const all = Object.values(items);
  const level = energy && Date.now() - energy.at < ENERGY_STALE_MS ? energy.level : null;
  const doneToday = all.filter((it) => it.status === "done" && !it.deleted && isToday(it.doneAt)).length;
  const sorting = all.filter((it) => it.kind === null && !it.deleted).length;
  const current = pick(all, level);

  const flash = (text: string, tone: Tone = "info") => {
    setNote({ text, tone });
    setTimeout(() => setNote(null), 2600);
  };
  const toast = note && (
    <div className={`q-banner toast is-${note.tone}`} role="status">
      <div className="q-banner-text">
        <span className="q-banner-title">{note.text}</span>
      </div>
    </div>
  );

  // Finished state: the check sweeps in, a banner says it in words.
  if (celebrate) {
    return (
      <section className="done-state" onClick={() => setCelebrate(null)}>
        <span className="done-mark">
          <IconCheck size={120} accent draw />
        </span>
        <div className="q-banner is-success" role="status">
          <div className="q-banner-text">
            <span className="q-banner-title">{celebrate}</span>
            <span className="q-banner-sub">{doneToday} done today</span>
          </div>
        </div>
        <button className="q-btn is-lg is-block" onClick={() => setCelebrate(null)}>
          Show next
        </button>
      </section>
    );
  }

  if (!level || askEnergy) {
    const choose = (e: Energy) => {
      setEnergy(e);
      setAskEnergy(false);
    };
    return (
      <section>
        <Top title={<Wordmark />} />
        <h1 className="title">How is your energy right now?</h1>
        <div className="energy-choices">
          <button className="q-tile is-stack" onClick={() => choose("low")}>
            Low
          </button>
          <button className="q-tile is-stack" onClick={() => choose("medium")}>
            Okay
          </button>
          <button className="q-tile is-stack" onClick={() => choose("high")}>
            Good
          </button>
        </div>
        <p className="q-hint">No wrong answer. It only changes what gets suggested.</p>
      </section>
    );
  }

  const header = (
    <>
      <Top
        title={<Wordmark />}
        right={
          <button className="q-pill" onClick={() => setAskEnergy(true)}>
            Energy {ENERGY_WORD[level]}
          </button>
        }
      />
      {(doneToday > 0 || sorting > 0 || sync === "offline") && (
        <div className="status-line">
          {doneToday > 0 && <span className="caption">{doneToday} done today</span>}
          {sorting > 0 && <span className="caption">Sorting {sorting} new</span>}
          {sync === "offline" && <span className="caption">Offline. Saved on this device.</span>}
        </div>
      )}
    </>
  );

  if (!current) {
    return (
      <section>
        {header}
        <div className="q-card empty">
          <h1 className="title">Nothing needs you right now.</h1>
          <p className="q-hint">Rest, or dump whatever is on your mind.</p>
          <button className="q-btn is-primary is-lg is-block" onClick={goDump}>
            Dump a thought
          </button>
        </div>
        {toast}
      </section>
    );
  }

  const it: Item = current.item;
  const nextStep = it.steps.find((s) => !s.done);
  const stepIndex = nextStep ? it.steps.indexOf(nextStep) : -1;

  const done = () => {
    if (nextStep) {
      const steps = it.steps.map((s) => (s.id === nextStep.id ? { ...s, done: true } : s));
      update(it.id, { steps });
      if (steps.some((s) => !s.done)) {
        flash("Step done. The next one is small too.", "success");
        return;
      }
    }
    complete(it.id);
    setCelebrate(CHEERS[Math.floor(Math.random() * CHEERS.length)]);
  };

  const notNow = (mode: "else" | "tomorrow" | "drop") => {
    setSheet(false);
    if (mode === "drop") {
      update(it.id, { status: "dropped" });
      flash("Let go. That is a decision, not a failure.");
    } else if (mode === "tomorrow") {
      update(it.id, { snoozedUntil: tomorrowMorning(), skips: it.skips + 1 });
      flash("Moved to tomorrow.");
    } else {
      update(it.id, { snoozedUntil: new Date(Date.now() + 45 * 60_000).toISOString(), skips: it.skips + 1 });
    }
  };

  const breakDown = async () => {
    setBreaking(true);
    try {
      const res = await fetch(`${API}/breakdown`, {
        method: "POST",
        headers: apiHeaders(),
        body: JSON.stringify({ id: it.id }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const { steps } = (await res.json()) as { steps: Item["steps"] };
      applyServerItem({ ...it, steps });
    } catch {
      flash("No connection, so no breakdown. Try just the first 5 minutes.");
    } finally {
      setBreaking(false);
    }
  };

  const canBreakDown = !nextStep && it.kind === "task";

  return (
    <section>
      {header}
      <article className="q-card focus">
        <span className="caption">{current.reason}</span>
        {nextStep ? (
          <>
            <h1 className="display">{nextStep.title}</h1>
            <div className="q-progress" aria-hidden="true">
              <i style={{ width: `${(stepIndex / it.steps.length) * 100}%` }} />
            </div>
            <span className="caption">
              Step {stepIndex + 1} of {it.steps.length} · {minutesLabel(nextStep.minutes)} · {it.title}
            </span>
          </>
        ) : (
          <>
            <h1 className="display">{it.title}</h1>
            <div className="focus-meta">
              {it.kind && <KindChip kind={it.kind} />}
              <span className="caption">{metaLine(it)}</span>
            </div>
          </>
        )}
      </article>

      <div className="focus-actions">
        <div className={canBreakDown ? "pair" : undefined}>
          {canBreakDown && (
            <button className="q-btn is-block" onClick={breakDown} disabled={breaking}>
              {breaking ? "Breaking it down" : "Break it down"}
            </button>
          )}
          <button className="q-btn is-block" onClick={() => setSheet(true)}>
            Not now
          </button>
        </div>
        <button className="q-btn is-primary is-lg is-block" onClick={done}>
          {nextStep ? "Step done" : "Done"}
        </button>
      </div>

      {sheet && (
        <div className="sheet-backdrop" onClick={() => setSheet(false)}>
          <div className="q-sheet" role="dialog" aria-label="Not now" onClick={(e) => e.stopPropagation()}>
            <div className="q-sheet-grip" />
            <h2 className="q-sheet-title">Not now</h2>
            <button className="q-action" onClick={() => notNow("else")}>
              <IconRefresh />
              Show me something else
            </button>
            <button className="q-action" onClick={() => notNow("tomorrow")}>
              <IconCalendar />
              Move to tomorrow
            </button>
            <button className="q-action" onClick={() => notNow("drop")}>
              <IconX />
              Let it go
            </button>
          </div>
        </div>
      )}
      {toast}
    </section>
  );
}
