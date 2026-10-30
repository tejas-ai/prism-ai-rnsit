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
  // Older builds wrote fake API responses here. Retain hashed client assets,
  // but never carry these obsolete fixtures into a future deployment artifact.
  for (const name of ['content', 'session']) {
    await rm(join(target, 'api', name), { force: true });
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

      // Pre-render static entrypoints for public deep routes to guarantee direct 200 OK
      const { pageInfo } = await import("../server/public-site.mjs");
      for (const [route, [title, description]] of Object.entries(pageInfo)) {
        if (route === "/" || route.slice(1).includes("/")) continue;
        const routeHtml = html
          .replace(/<title>.*?<\/title>/, `<title>${title} | PRISM AI</title>`)
          .replace(
            /<meta\s+name="description"\s+content="[^"]*"/,
            `<meta name="description" content="${description.slice(0, 240)}"`,
          );
        const relPath = route.replace(/^\//, "");
        const targetHtml = join(staging, `${relPath}.html`);
        await writeFile(targetHtml, routeHtml);
      }
      const notFoundHtml = html.replace(
        /<title>.*?<\/title>/,
        `<title>Page Not Found | PRISM AI</title>`,
      );
      await writeFile(join(staging, "404.html"), notFoundHtml);
    } finally {
      await renderer.close();
    }
    await publishBuild(staging, join(project, "dist"));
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
