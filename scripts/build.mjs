import { build, createServer } from "vite";
import { spawnSync } from "node:child_process";
import {
  cp,
  copyFile,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import { dirname, resolve, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const project = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const cacheRoot = join(project, ".local-preview");

/** Publish assets first, retaining old hashes for tabs that already loaded an earlier entrypoint. */
export async function publishBuild(staging, destination) {
  const target = resolve(destination);
  await mkdir(target, { recursive: true });
  for (const entry of await readdir(staging, { withFileTypes: true })) {
    if (entry.name === "index.html") continue;
    const path = resolve(target, entry.name);
    if (relative(target, path).startsWith("..") || path === target)
      throw new Error("Unsafe build output path.");
    await cp(join(staging, entry.name), path, { recursive: true, force: true });
  }
  const nextIndex = join(target, `.index-${process.pid}.html`);
  await copyFile(join(staging, "index.html"), nextIndex);
  await rename(nextIndex, join(target, "index.html"));
  await writeFile(
    join(target, "build-info.json"),
    JSON.stringify({ builtAt: new Date().toISOString() }),
  );
}

async function main() {
  const types = spawnSync(
    process.execPath,
    [join(project, "node_modules/typescript/bin/tsc"), "-b"],
    { cwd: project, stdio: "inherit" },
  );
  if (types.status !== 0) process.exit(types.status || 1);
  await mkdir(cacheRoot, { recursive: true });
  const staging = await mkdtemp(join(cacheRoot, "prism-build-"));
  if (dirname(staging) !== cacheRoot || !staging.startsWith(cacheRoot + sep))
    throw new Error("Unsafe staging directory.");
  try {
    await build({
      root: project,
      build: { outDir: staging, emptyOutDir: true },
    });
    const renderer = await createServer({
      root: project,
      optimizeDeps: { noDiscovery: true, include: [] },
      server: { middlewareMode: true },
      appType: "custom",
    });
    try {
      const { renderHome } = await renderer.ssrLoadModule(
        "/src/entry-prerender.tsx",
      );
      const indexPath = join(staging, "index.html");
      let html = (await readFile(indexPath, "utf8")).replaceAll(
        'rel="modulepreload"',
        'rel="modulepreload" fetchpriority="low"',
      );
      const assetFiles = await readdir(join(staging, "assets"));
      const prismChunk = assetFiles.find(name => name.startsWith("PrismThreeScene-") && name.endsWith(".js"));
      if (prismChunk) {
        html = html.replace('</head>', `  <link rel="modulepreload" href="/assets/${prismChunk}" />\n  </head>`);
      }
      const stylesheet =
        /<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"[^>]*>/.exec(html);
      const criticalCss = stylesheet
        ? await readFile(
            join(staging, stylesheet[1].replace(/^\//, "")),
            "utf8",
          )
        : "";
      // Publish markup and matching module URLs as one atomic document.
      await writeFile(
        indexPath,
        html.replace(
          "</body>",
          () =>
            `<template id="prism-home-shell">${renderHome()}</template><template id="prism-home-css">${criticalCss}</template></body>`,
        ),
      );
    } finally {
      await renderer.close();
    }
    await publishBuild(staging, join(project, "dist"));
    try {
      const { seedContent } = await import("../server/seed.mjs");
      const { publicContent } = await import("../server/domain.mjs");
      const content = publicContent(seedContent);
      content.serverTime = new Date().toISOString();
      const distApiDir = join(project, "dist", "api");
      await mkdir(distApiDir, { recursive: true });
      await writeFile(join(distApiDir, "content"), JSON.stringify(content));
      await writeFile(join(distApiDir, "session"), JSON.stringify({ user: null }));
    } catch (e) {
      console.warn("Could not write static api fallbacks:", e.message);
    }
    console.log(
      "Published complete build. Previously issued module URLs remain available.",
    );
  } finally {
    // Only the exact generated staging directory is eligible for recursive cleanup.
    if (
      dirname(staging) === cacheRoot &&
      staging.startsWith(join(cacheRoot, "prism-build-"))
    )
      await rm(staging, { recursive: true, force: true });
  }
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  await main();
