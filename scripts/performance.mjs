import lighthouse from "lighthouse";
import desktopConfig from "lighthouse/core/config/desktop-config.js";
import { launch } from "chrome-launcher";
import { writeFileSync, mkdirSync } from "node:fs";
import { createApp } from "../server/app.mjs";
// Compile first. Measure the production bundle on an isolated database, without .env.
const app = createApp({ seed: true, rateLimit: 100000 });
const server = app.listen(0, "127.0.0.1");
await new Promise((resolve) => server.once("listening", resolve));
const base =
  process.env.PRISM_BASE_URL || `http://127.0.0.1:${server.address().port}/`;
mkdirSync("artifacts", { recursive: true });
const destination = process.env.PRISM_PERF_DIR || "artifacts";
mkdirSync(destination, { recursive: true });
const summaries = [];
const chrome = await launch({
  chromePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  chromeFlags: ["--headless", "--no-first-run"],
});
try {
  for (const preset of ["mobile", "desktop"]) {
    const result = await lighthouse(
      base,
      {
        port: chrome.port,
        output: "json",
        onlyCategories: [
          "performance",
          "accessibility",
          "best-practices",
          "seo",
        ],
        logLevel: "error",
      },
      preset === "desktop" ? desktopConfig : undefined,
    );
    writeFileSync(
      `${destination}/master-lighthouse-${preset}.json`,
      result.report,
    );
    summaries.push({
      preset,
      scores: Object.fromEntries(
        Object.entries(result.lhr.categories).map(([key, category]) => [
          key,
          Math.round(category.score * 100),
        ]),
      ),
      metrics: Object.fromEntries(
        [
          "largest-contentful-paint",
          "cumulative-layout-shift",
          "total-blocking-time",
          "first-contentful-paint",
        ].map((key) => [
          key,
          {
            value: result.lhr.audits[key].numericValue,
            display: result.lhr.audits[key].displayValue,
          },
        ]),
      ),
    });
    console.log(
      JSON.stringify(
        {
          preset,
          scores: Object.fromEntries(
            Object.entries(result.lhr.categories).map(([k, v]) => [
              k,
              Math.round(v.score * 100),
            ]),
          ),
          metrics: Object.fromEntries(
            [
              "largest-contentful-paint",
              "cumulative-layout-shift",
              "total-blocking-time",
              "first-contentful-paint",
            ].map((k) => [k, result.lhr.audits[k].displayValue]),
          ),
          issues: Object.values(result.lhr.audits)
            .filter((a) => a.score !== null && a.score < 0.9 && a.details)
            .map((a) => ({ id: a.id, title: a.title, value: a.displayValue }))
            .slice(0, 15),
        },
        null,
        2,
      ),
    );
  }
} finally {
  await chrome.kill();
  await new Promise((resolve) => server.close(resolve));
  app.locals.close();
}
writeFileSync(
  `${destination}/master-performance.json`,
  JSON.stringify(
    {
      at: new Date().toISOString(),
      base,
      environment:
        "Lighthouse lab; compiled production assets with isolated in-memory demo content. Default mobile throttling and desktop preset. Not field INP or tunnel network performance.",
      summaries,
    },
    null,
    2,
  ),
);
