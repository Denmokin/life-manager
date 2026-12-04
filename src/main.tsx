import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { startSync } from "./store.ts";
import "@fontsource/outfit/300.css";
import "@fontsource/outfit/500.css";
import "@fontsource/outfit/600.css";
import "@fontsource/figtree/400.css";
import "@fontsource/figtree/500.css";
import "@fontsource/figtree/600.css";
import "./quiet/tokens.css";
import "./quiet/components.css";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

startSync();

// Offline shell + installable app. Browsers only allow this on HTTPS or localhost.
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  const base = import.meta.env.BASE_URL; // "/" locally, "/life-manager/" on GitHub Pages
  navigator.serviceWorker.register(`${base}sw.js`, { scope: base }).catch(() => {});
}
