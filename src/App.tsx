import { useEffect, useState } from "react";
import { Now } from "./Now.tsx";
import { Dump } from "./Dump.tsx";
import { All } from "./All.tsx";
import { setToken, useStore } from "./store.ts";
import { IconList, IconNow, IconPlus } from "./icons.tsx";

type Tab = "now" | "dump" | "all";

function tabFromHash(): Tab {
  const h = location.hash.replace("#", "");
  return h === "dump" || h === "all" ? h : "now";
}

/** Shown on every screen until the passphrase matches the server's APP_TOKEN. */
function PassphraseGate() {
  const { sync } = useStore();
  const [value, setValue] = useState("");
  if (sync !== "needs-token") return null;
  return (
    <form
      className="q-card"
      style={{ display: "grid", gap: "var(--space-3)" }}
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim()) setToken(value.trim());
      }}
    >
      <div className="q-banner is-info">
        <div className="q-banner-text">
          <span className="q-banner-title">Enter your passphrase to sync</span>
          <span className="q-banner-sub">Your dumps are safe on this device meanwhile.</span>
        </div>
      </div>
      <div className="passphrase-form">
        <label className="q-field">
          <span className="q-label">App passphrase</span>
          <span className="q-input">
            <input
              type="password"
              value={value}
              autoComplete="current-password"
              onChange={(e) => setValue(e.target.value)}
            />
          </span>
        </label>
        <button className="q-btn is-primary" type="submit">
          Unlock
        </button>
      </div>
    </form>
  );
}

export function App() {
  const [tab, setTab] = useState<Tab>(tabFromHash);

  const go = (t: Tab) => {
    setTab(t);
    history.replaceState(null, "", t === "now" ? location.pathname : `#${t}`);
  };

  useEffect(() => {
    const onHash = () => setTab(tabFromHash());
    // Desktop: press "n" anywhere to dump a thought, Escape to go back.
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea, select");
      if (!typing && e.key === "n" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        go("dump");
      }
      if (e.key === "Escape" && tab === "dump") go("now");
    };
    window.addEventListener("hashchange", onHash);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("keydown", onKey);
    };
  }, [tab]);

  const navItem = (t: Tab, label: string, icon: React.ReactNode) => (
    <button className="q-nav-item" aria-current={tab === t ? "page" : undefined} onClick={() => go(t)}>
      <span className="q-nav-ind">{icon}</span>
      {label}
    </button>
  );

  return (
    <div className="q app">
      <main>
        <PassphraseGate />
        {tab === "now" && <Now goDump={() => go("dump")} />}
        {tab === "dump" && <Dump />}
        {tab === "all" && <All />}
      </main>
      <nav className="q-nav tabs" aria-label="Screens">
        {navItem("now", "Now", <IconNow />)}
        {navItem("dump", "Dump", <IconPlus />)}
        {navItem("all", "Everything", <IconList />)}
      </nav>
    </div>
  );
}
