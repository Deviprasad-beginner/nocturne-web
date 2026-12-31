/**
 * sitemap.routes.ts
 *
 * Serves:
 *   GET /sitemap.xml       — Clean canonical XML sitemap driven by shared/services.ts
 *   GET /robots.txt        — Crawler rules with explicit disallow list
 *   GET /.well-known/security.txt — Security contact disclosure
 */

import { Router, type Request, type Response } from "express";
import { LIVE_SERVICES, SITE_BASE_URL, STATIC_SEO_ROUTES } from "../../shared/services";

const router = Router();

interface SitemapEntry {
  path: string;
  changefreq: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority: number;
}

const routes: SitemapEntry[] = [
  { path: "/", changefreq: "daily", priority: 1.0 },
  ...STATIC_SEO_ROUTES.map((r) => ({
    path: r.path,
    changefreq: r.changefreq,
    priority: r.priority,
  })),
  ...LIVE_SERVICES.map((s) => ({
    path: s.slug,
    changefreq: s.seo.changefreq,
    priority: s.seo.priority,
  })),
];

// Deduplicate canonical paths
const uniqueRoutes = Array.from(
  new Map(routes.map((entry) => [entry.path, entry])).values()
);

// ── /sitemap.xml ─────────────────────────────────────────────────────────────

function buildSitemapXml(): string {
  const lastmod = new Date().toISOString().split("T")[0];

  const urlEntries = uniqueRoutes
    .map(
      ({ path, changefreq, priority }) => `
  <url>
    <loc>${SITE_BASE_URL}${path === "/" ? "/" : path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority.toFixed(1)}</priority>
  </url>`
    )
    .join("");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9
    http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">
${urlEntries}
</urlset>`;
}

router.get("/sitemap.xml", (_req: Request, res: Response) => {
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=86400, stale-while-revalidate=3600");
  res.status(200).send(buildSitemapXml());
});

// ── /robots.txt ───────────────────────────────────────────────────────────────

const ROBOTS_TXT = `User-agent: *
Allow: /

# Public canonical feature & static pages
${uniqueRoutes
  .filter((r) => r.path !== "/")
  .map((r) => `Allow: ${r.path}`)
  .join("\n")}

# Private / user-specific routes — no indexing
Disallow: /settings
Disallow: /profile
Disallow: /notifications
Disallow: /first-night
Disallow: /auth
Disallow: /login
Disallow: /reader/
Disallow: /ebook-reader/

# API routes — never index
Disallow: /api/

# Sitemap
Sitemap: ${SITE_BASE_URL}/sitemap.xml
`;

router.get("/robots.txt", (_req: Request, res: Response) => {
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.status(200).send(ROBOTS_TXT);
});

// ── /.well-known/security.txt ─────────────────────────────────────────────────

const SECURITY_TXT = `Contact: mailto:security@nocturnesocial.in
Preferred-Languages: en
Canonical: ${SITE_BASE_URL}/.well-known/security.txt
Policy: ${SITE_BASE_URL}/privacy
Expires: ${new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()}
Acknowledgments: ${SITE_BASE_URL}/help
`;

router.get("/.well-known/security.txt", (_req: Request, res: Response) => {
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.status(200).send(SECURITY_TXT);
});

export default router;
