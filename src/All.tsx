import { useState } from "react";
import type { Energy, Importance, Item, Kind } from "../shared/types.ts";
import { isToday } from "./picker.ts";
import { getToken, reopen, setToken, update, useStore, type SyncState } from "./store.ts";
import { HoldButton, KIND_LABEL, metaLine, Top } from "./bits.tsx";
import { IconChevron } from "./icons.tsx";

const ORDER: Kind[] = ["task", "people", "hobby", "rest", "someday"];
const GROUP_LABEL: Record<Kind, string> = {
  task: "Tasks",
  people: "People",
  hobby: "Hobbies",
  rest: "Rest",
  someday: "Someday",
};

export function All() {
  const { items, sync, aiEnabled } = useStore();
  const [open, setOpen] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);
  const all = Object.values(items).filter((it) => !it.deleted);
  const live = all.filter((it) => it.status === "open");
  const doneToday = all.filter((it) => it.status === "done" && isToday(it.doneAt));
  const unsorted = live.filter((it) => it.kind === null);

  const row = (it: Item) => (
    <li key={it.id} className={open === it.id ? "is-open" : ""}>
      <button className="q-row" aria-expanded={open === it.id} onClick={() => setOpen(open === it.id ? null : it.id)}>
        <span className="q-row-text">
          <span className="q-row-title wrap">{it.title}</span>
          <span className="q-row-sub">{it.kind ? metaLine(it) : "Sorting"}</span>
        </span>
        <IconChevron size={20} className="chev" />
      </button>
      {open === it.id && <Editor item={it} close={() => setOpen(null)} />}
    </li>
  );

  return (
    <section>
      <Top title={<h1 className="top-title">Everything</h1>} />

      {unsorted.length > 0 && (
        <>
          <h2 className="q-group-label">Being sorted</h2>
          <ul className="q-list">{unsorted.map(row)}</ul>
        </>
      )}
      {ORDER.map((kind) => {
        const list = live
          .filter((it) => it.kind === kind)
          .sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999") || a.createdAt.localeCompare(b.createdAt));
        if (!list.length) return null;
        return (
          <div key={kind} style={{ display: "grid", gap: "var(--space-2)" }}>
            <h2 className="q-group-label">
              {GROUP_LABEL[kind]} <span className="caption">{list.length}</span>
            </h2>
            <ul className="q-list">{list.map(row)}</ul>
          </div>
        );
      })}
      {live.length === 0 && (
        <div className="q-card">
          <p className="q-hint" style={{ margin: 0 }}>
            Nothing here yet. Everything you dump shows up here.
          </p>
        </div>
      )}

      {doneToday.length > 0 && (
        <ul className={`q-list is-done`}>
          <li className={showDone ? "is-open" : ""}>
            <button className="q-row" aria-expanded={showDone} onClick={() => setShowDone((s) => !s)}>
              <span className="q-row-text">
                <span className="q-row-title" style={{ textDecoration: "none", color: "var(--ink)" }}>
                  Done today
                </span>
                <span className="q-row-sub">{doneToday.length} finished</span>
              </span>
              <IconChevron size={20} className="chev" />
            </button>
          </li>
          {showDone &&
            doneToday.map((it) => (
              <li key={it.id} className="q-row">
                <span className="q-row-text">
                  <span className="q-row-title wrap">{it.title}</span>
                </span>
                <button className="q-btn is-sm is-ghost" onClick={() => reopen(it.id)}>
                  Undo
                </button>
              </li>
            ))}
        </ul>
      )}

      <Settings sync={sync} aiEnabled={aiEnabled} />
    </section>
  );
}

function Editor({ item, close }: { item: Item; close: () => void }) {
  const [draft, setDraft] = useState(item);
  const set = <K extends keyof Item>(k: K, v: Item[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const save = () => {
    update(item.id, {
      title: draft.title.trim() || item.title,
      kind: draft.kind ?? "task",
      minutes: draft.minutes,
      due: draft.due || null,
      energy: draft.energy,
      importance: draft.importance,
      sortedBy: "me",
    });
    close();
  };
  const markDone = () => {
    update(item.id, { status: "done", doneAt: new Date().toISOString() });
    close();
  };
  const remove = () => {
    update(item.id, { deleted: true });
    close();
  };

  return (
    <div className="editor">
      <label className="q-field">
        <span className="q-label">Title</span>
        <span className="q-input">
          <input value={draft.title} onChange={(e) => set("title", e.target.value)} />
        </span>
      </label>
      <div className="editor-grid">
        <label className="q-field">
          <span className="q-label">Kind</span>
          <span className="q-input">
            <select value={draft.kind ?? "task"} onChange={(e) => set("kind", e.target.value as Kind)}>
              {ORDER.map((k) => (
                <option key={k} value={k}>
                  {KIND_LABEL[k]}
                </option>
              ))}
            </select>
          </span>
        </label>
        <label className="q-field">
          <span className="q-label">Minutes</span>
          <span className="q-input">
            <input
              type="number"
              min={1}
              value={draft.minutes}
              onChange={(e) => set("minutes", Math.max(1, Number(e.target.value) || 1))}
            />
          </span>
        </label>
        <label className="q-field">
          <span className="q-label">Due</span>
          <span className="q-input">
            <input type="date" value={draft.due ?? ""} onChange={(e) => set("due", e.target.value || null)} />
          </span>
        </label>
        <label className="q-field">
          <span className="q-label">Energy needed</span>
          <span className="q-input">
            <select value={draft.energy} onChange={(e) => set("energy", e.target.value as Energy)}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </span>
        </label>
        <label className="q-field">
          <span className="q-label">Importance</span>
          <span className="q-input">
            <select value={draft.importance} onChange={(e) => set("importance", e.target.value as Importance)}>
              <option value="low">Low</option>
              <option value="normal">Normal</option>
              <option value="high">High</option>
            </select>
          </span>
        </label>
      </div>
      <div className="editor-actions">
        <button className="q-btn is-primary" onClick={save}>
          Save changes
        </button>
        <button className="q-btn" onClick={markDone}>
          Mark done
        </button>
        <HoldButton onConfirm={remove}>Hold to delete</HoldButton>
      </div>
    </div>
  );
}

const SYNC_PILL: Record<SyncState, { cls: string; text: string }> = {
  ok: { cls: "is-ok", text: "Synced" },
  syncing: { cls: "", text: "Syncing" },
  offline: { cls: "", text: "Offline. Saved on this device" },
  "needs-token": { cls: "is-off", text: "Passphrase needed" },
};

function Settings({ sync, aiEnabled }: { sync: SyncState; aiEnabled: boolean }) {
  const [token, setTokenDraft] = useState(getToken());
  const pill = SYNC_PILL[sync];
  return (
    <div className="q-card settings">
      <h2 className="q-card-title">Settings</h2>
      <div className="settings-row">
        <span className={`q-pill ${pill.cls}`}>{pill.text}</span>
        <span className="q-pill">{aiEnabled ? "AI sorting on" : "AI sorting off. Simple rules for now"}</span>
      </div>
      <form
        className="passphrase-form"
        onSubmit={(e) => {
          e.preventDefault();
          setToken(token.trim());
        }}
      >
        <label className="q-field">
          <span className="q-label">App passphrase</span>
          <span className="q-input">
            <input
              type="password"
              value={token}
              autoComplete="current-password"
              onChange={(e) => setTokenDraft(e.target.value)}
            />
          </span>
        </label>
        <button className="q-btn" type="submit">
          Save passphrase
        </button>
      </form>
    </div>
  );
}
