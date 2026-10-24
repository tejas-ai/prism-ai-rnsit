import express from "express";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

export const pageInfo = {
  "/": [
    "Stay curious. Build what’s next.",
    "Explore artificial intelligence with PRISM AI at RNSIT. Learn together, build projects, and find your community.",
  ],
  "/about": [
    "About PRISM AI",
    "Our mission, interests, faculty coordination, and student community at RNSIT, Bengaluru.",
  ],
  "/events": [
    "Events & workshops",
    "Discover PRISM AI workshops, competitions, schedules, and event registration.",
  ],
  "/projects": [
    "Projects & research",
    "Explore reviewed student projects, their ideas, technologies, and contributions.",
  ],
  "/projects/submit": [
    "Submit a project",
    "Share your AI project with PRISM AI for editorial review.",
  ],
  "/learn": [
    "AI knowledge hub",
    "Find attributed AI learning resources, documentation, and practical starting points.",
  ],
  "/promptverse": [
    "PromptVerse",
    "Explore AI missions, participation rules, deadlines, and your submissions.",
  ],
  "/roadmaps": [
    "AI career roadmaps",
    "Explore eight learning paths from foundations to practical AI projects.",
  ],
  "/community": [
    "Community",
    "Ask questions, share resources, and find collaborators in the PRISM AI community.",
  ],
  "/tools": [
    "AI tools",
    "Discover AI tools, getting-started guides, use cases, and past showcases.",
  ],
  "/announcements": [
    "Announcements",
    "Published PRISM AI event updates, opportunities, recruitment, and results.",
  ],
  "/recruitment": [
    "Join the team",
    "Explore club teams and track your expression of interest.",
  ],
  "/news": [
    "AI news & research",
    "Explore curated, attributed AI research and official source collections.",
  ],
  "/gallery": [
    "Digital gallery",
    "Authorized PRISM AI event and community photographs, when available.",
  ],
  "/playground": [
    "AI playground",
    "Try local prompt-building tools and explore upcoming AI experiments.",
  ],
  "/leaderboard": [
    "Contribution leaderboard",
    "Recognizing verified contributions from students who choose to appear publicly.",
  ],
  "/admin": ["Administration", "Protected PRISM AI platform administration."],
  "/profile": [
    "Your space",
    "Your private PRISM AI profile, registrations, submissions, and contribution history.",
  ],
};
const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );

export function installPublicSite(
  app,
  { distPath, getContent, origin, indexable = false },
) {
  if (!existsSync(resolve(distPath, "index.html"))) return;
  const base = origin?.replace(/\/$/, "");
  app.get("/robots.txt", (_req, res) =>
    res
      .type("text/plain")
      .send(
        indexable && base
          ? `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin\nDisallow: /profile\n${base ? `Sitemap: ${base}/sitemap.xml\n` : ""}`
          : "User-agent: *\nDisallow: /\n",
      ),
  );
  app.get("/sitemap.xml", (_req, res) => {
    const content = getContent();
    const paths = Object.keys(pageInfo).filter(
      (path) => !["/admin", "/profile", "/projects/submit"].includes(path),
    );
    for (const collection of ["events", "projects"])
      for (const item of content[collection] || [])
        paths.push(`/${collection}/${encodeURIComponent(item.id)}`);
    res
      .type("application/xml")
      .send(
        `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${base ? paths.map((path) => `<url><loc>${escape(base + path)}</loc></url>`).join("") : ""}</urlset>`,
      );
  });
  app.use(
    express.static(distPath, {
      index: false,
      maxAge: 0,
      setHeaders(res, path) {
        if (/[\\/]assets[\\/]/.test(path))
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      },
    }),
  );
  // A missing module must never receive the SPA document with a successful status.
  app.use("/assets", (_req, res) =>
    res
      .status(404)
      .type("text/plain")
      .send("Asset not found. Refresh the page to load the current build."),
  );
  app.get("/{*path}", (req, res, next) => {
    if (/\.[a-z0-9]{1,12}$/i.test(req.path) || req.path.startsWith("/."))
      return res.status(404).type("text/plain").send("File not found.");
    const path = req.path.replace(/\/$/, "") || "/";
    let info = pageInfo[path];
    const detail = /^\/(events|projects)\/([^/]+)$/.exec(path);
    if (detail && !info) {
      const record = getContent()[detail[1]]?.find(
        (item) => item.id === detail[2],
      );
      if (record) info = [record.title, record.description];
    }
    const found = Boolean(info);
    info ||= ["Page not found", "This PRISM AI page could not be found."];
    const privatePage = ["/admin", "/profile", "/projects/submit"].includes(
      path,
    );
    try {
      let html = readFileSync(resolve(distPath, "index.html"), "utf8");
      html = html
        .replace(/<title>[\s\S]*?<\/title>/, "")
        .replace(
          /<meta\s+(?:name="description"|property="og:[^"]+")[\s\S]*?>/g,
          "",
        );
      // Hydrate the exact anonymous React tree on the homepage. The hero image
      // paints from HTML without waiting for JavaScript to build a new DOM node.
      const shell =
        /<template id="prism-home-shell">([\s\S]*?)<\/template>/.exec(html);
      const homeCss =
        /<template id="prism-home-css">([\s\S]*?)<\/template>/.exec(html);
      html = html.replace(
        /<template id="prism-home-css">[\s\S]*?<\/template>/,
        "",
      );
      if (path === "/" && homeCss)
        html = html.replace(
          /<link[^>]+rel="stylesheet"[^>]*>/,
          () => `<style data-prism-critical>${homeCss[1]}</style>`,
        );
      html = html.replace(
        /<template id="prism-home-shell">[\s\S]*?<\/template>/,
        "",
      );
      if (path === "/" && shell)
        html = html.replace(
          '<div id="root"></div>',
          () => `<div id="root" data-prerendered="true">${shell[1]}</div>`,
        );
      // Hero image preloads belong only to the homepage.
      if (path !== "/") {
        html = html
          .replace(/<link\s[^>]*rel="preload"[^>]*as="image"[^>]*>/g, "")
          .replace(
            /<div class="hero-initial-paint"[\s\S]*?<\/picture>\s*<\/div>/g,
            "",
          );
      }
      const title = `${info[0]} | PRISM AI`;
      const description = info[1].slice(0, 240);
      const url = base ? base + path : "";
      const metadata = `<title>${escape(title)}</title><meta name="description" content="${escape(description)}"><meta name="robots" content="${indexable && found && !privatePage ? "index,follow" : "noindex,nofollow"}"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">${base ? `<link rel="canonical" href="${escape(url)}"><meta property="og:url" content="${escape(url)}"><meta property="og:image" content="${escape(base + "/art/prism-world.webp")}">` : ""}`;
      res
        .status(found ? 200 : 404)
        .set("Cache-Control", "no-cache")
        .type("html")
        .send(html.replace("</head>", metadata + "</head>"));
    } catch (error) {
      next(error);
    }
  });
}
