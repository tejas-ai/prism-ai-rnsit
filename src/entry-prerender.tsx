import React from "react";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import App from "./App";

// Only the anonymous, initial homepage is rendered at build time. Private data
// and the live catalog still come from the authenticated API after hydration.
export function renderHome() {
  return renderToString(
    <React.StrictMode>
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    </React.StrictMode>,
  );
}
