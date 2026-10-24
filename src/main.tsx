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
