import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./styles.css";
import "./cinematic.css";
import "./experience.css";
import "./spectrum.css";
import "./workflows.css";
import "./mobile-polish.css";

// Check if intro is explicitly requested via query param (e.g. ?prismIntro=1)
function checkIntroActive(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get("prismIntro") === "1";
  } catch {
    return false;
  }
}

const isIntroActive = typeof document !== "undefined" && checkIntroActive();
if (isIntroActive) {
  document.documentElement.dataset.prismIntroActive = "true";
}

const root = document.getElementById("root")!;
const application = (
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);

let appHydrated = false;
function hydrateApp() {
  if (appHydrated) return;
  appHydrated = true;
  if (root.dataset.prerendered === "true")
    ReactDOM.hydrateRoot(root, application);
  else
    ReactDOM.createRoot(root).render(application);
}

if (isIntroActive) {
  window.addEventListener("prism-intro-dismissed", hydrateApp, { once: true });
  import("./PrismIntroScreen").then(({ default: PrismIntroScreen }) => {
    let prismIntroHost = document.getElementById("prism-intro-root");
    if (!prismIntroHost) {
      prismIntroHost = document.createElement("div");
      prismIntroHost.id = "prism-intro-root";
      document.body.appendChild(prismIntroHost);
    }
    ReactDOM.createRoot(prismIntroHost).render(<PrismIntroScreen onComplete={hydrateApp} />);
  });
} else {
  if (root.dataset.prerendered === "true")
    requestAnimationFrame(() =>
      requestAnimationFrame(() => hydrateApp()),
    );
  else hydrateApp();
}
