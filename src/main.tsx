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
import PrismIntroScreen from "./PrismIntroScreen";
import "./prism-intro-screen.css";

// Section A.8: Eagerly initiate the network fetch / module preload for the heavy 3D scene chunk
if (typeof window !== "undefined") {
  import("./PrismThreeScene").catch(() => {});
}

// Section A.8: Check if intro will be active to coordinate Home's animations
const TEST_BYPASS_KEY = "prism:intro:automated-test-bypass:v2";
function checkIntroActive(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    const mode = params.get("prismIntro");
    if (mode === "0") return false;
    if (mode === "1") return true;
    if (window.localStorage.getItem(TEST_BYPASS_KEY) === "1") return false;
    return true;
  } catch {
    return true;
  }
}

if (typeof document !== "undefined" && checkIntroActive()) {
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
if (root.dataset.prerendered === "true")
  requestAnimationFrame(() =>
    requestAnimationFrame(() => ReactDOM.hydrateRoot(root, application)),
  );
else ReactDOM.createRoot(root).render(application);

// 2026-10-25-v1: separate, opt-in first-visit brand entrance.
const prismIntroHost = document.createElement("div");
prismIntroHost.id = "prism-intro-root";
document.body.appendChild(prismIntroHost);
ReactDOM.createRoot(prismIntroHost).render(<PrismIntroScreen />);
