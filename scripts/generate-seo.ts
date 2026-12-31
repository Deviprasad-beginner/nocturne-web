/**
 * Build-time SEO Generator
 *
 * Runs after `vite build`:
 * 1. Generates per-route static HTML shells (`dist/public/<route>/index.html`)
 *    from `shared/services.ts` so every service entry point serves unique
 *    <title>, <meta description>, <link rel="canonical">, OG/Twitter tags,
 *    and BreadcrumbList JSON-LD *before* JavaScript executes.
 * 2. Regenerates `dist/public/sitemap.xml` and `client/public/sitemap.xml`
 *    with canonical URLs only (no duplicate aliases) and a fresh `lastmod`.
 */

import fs from "node:fs";
import path from "node:path";
import {
  LIVE_SERVICES,
  SERVICE_PILLARS,
  SITE_BASE_URL,
  STATIC_SEO_ROUTES,
} from "../shared/services.ts";

const ROOT = path.resolve(process.cwd());
const DIST_PUBLIC = path.join(ROOT, "dist", "public");
const CLIENT_PUBLIC = path.join(ROOT, "client", "public");
const TEMPLATE_PATH = path.join(DIST_PUBLIC, "index.html");

interface RouteSeo {
  route: string;
  title: string;
  description: string;
  keywords: string;
  changefreq: "daily" | "weekly" | "monthly";
  priority: number;
  appName?: string;
  schemaType?: "WebPage" | "WebApplication";
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function replaceMeta(html: string, pattern: RegExp, replacement: string): string {
  return pattern.test(html) ? html.replace(pattern, replacement) : html;
}

function buildRouteJsonLd(entry: RouteSeo, canonicalUrl: string): string {
  const isWebApp = entry.schemaType === "WebApplication";
  const pageNode = isWebApp
    ? {
        "@type": "WebApplication",
        name: entry.appName || entry.title.replace(/\s*[–-]\s*.*$/, ""),
        alternateName: `Nocturne ${entry.appName || entry.title.replace(/\s*\|\s*Nocturne$/i, "")}`,
        url: canonicalUrl,
        applicationCategory: "SocialNetworkingApplication",
        operatingSystem: "All",
        description: entry.description,
        isPartOf: { "@id": `${SITE_BASE_URL}/#website` },
      }
    : {
        "@type": "WebPage",
        name: entry.title,
        url: canonicalUrl,
        description: entry.description,
        isPartOf: { "@id": `${SITE_BASE_URL}/#website` },
        breadcrumb: {
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "Home",
              item: `${SITE_BASE_URL}/`,
            },
            {
              "@type": "ListItem",
              position: 2,
              name: entry.title.replace(/\s*\|\s*Nocturne$/i, ""),
              item: canonicalUrl,
            },
          ],
        },
      };

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_BASE_URL}/#website`,
        url: `${SITE_BASE_URL}/`,
        name: "Nocturne",
        alternateName: ["Nocturne Night Social Platform", "Nocturne Web", "Nocturne Social"],
        description: "The late-night anonymous social platform and sanctuary for night owls.",
        inLanguage: "en",
        sameAs: ["https://github.com/Deviprasad-beginner/nocturne-web"],
      },
      pageNode,
    ],
  };

  return `<script type="application/ld+json">${JSON.stringify(schema)}</script>`;
}

function buildRouteHtml(baseHtml: string, entry: RouteSeo): string {
  const canonicalUrl = `${SITE_BASE_URL}${entry.route}`;
  const safeTitle = escapeHtml(entry.title);
  const safeDesc = escapeHtml(entry.description);
  const safeKeywords = escapeHtml(entry.keywords);

  let html = baseHtml;

  // Canonical
  html = replaceMeta(
    html,
    /<link rel="canonical" href="[^"]*"\s*\/?>/,
    `<link rel="canonical" href="${canonicalUrl}" />`
  );

  // Title & basic meta
  html = replaceMeta(html, /<title>[^<]*<\/title>/, `<title>${safeTitle}</title>`);
  html = replaceMeta(
    html,
    /<meta name="title" content="[^"]*"\s*\/?>/,
    `<meta name="title" content="${safeTitle}" />`
  );
  html = replaceMeta(
    html,
    /<meta name="description" content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${safeDesc}" />`
  );
  html = replaceMeta(
    html,
    /<meta name="keywords" content="[^"]*"\s*\/?>/,
    `<meta name="keywords" content="${safeKeywords}" />`
  );

  // Open Graph
  html = replaceMeta(
    html,
    /<meta property="og:url" content="[^"]*"\s*\/?>/,
    `<meta property="og:url" content="${canonicalUrl}" />`
  );
  html = replaceMeta(
    html,
    /<meta property="og:title" content="[^"]*"\s*\/?>/,
    `<meta property="og:title" content="${safeTitle}" />`
  );
  html = replaceMeta(
    html,
    /<meta property="og:description" content="[^"]*"\s*\/?>/,
    `<meta property="og:description" content="${safeDesc}" />`
  );
  html = replaceMeta(
    html,
    /<meta property="og:image:alt" content="[^"]*"\s*\/?>/,
    `<meta property="og:image:alt" content="${safeTitle}" />`
  );

  // Twitter
  html = replaceMeta(
    html,
    /<meta name="twitter:url" content="[^"]*"\s*\/?>/,
    `<meta name="twitter:url" content="${canonicalUrl}" />`
  );
  html = replaceMeta(
    html,
    /<meta name="twitter:title" content="[^"]*"\s*\/?>/,
    `<meta name="twitter:title" content="${safeTitle}" />`
  );
  html = replaceMeta(
    html,
    /<meta name="twitter:description" content="[^"]*"\s*\/?>/,
    `<meta name="twitter:description" content="${safeDesc}" />`
  );
  html = replaceMeta(
    html,
    /<meta name="twitter:image:alt" content="[^"]*"\s*\/?>/,
    `<meta name="twitter:image:alt" content="${safeTitle}" />`
  );

  // Replace JSON-LD block with route-specific WebPage + BreadcrumbList schema
  html = replaceMeta(
    html,
    /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
    buildRouteJsonLd(entry, canonicalUrl)
  );

  // Tailor <noscript> heading/description for the route with crawlable pillar links
  const pillarLinks = SERVICE_PILLARS.map((pillar) => {
    const firstService = LIVE_SERVICES.find((s) => s.pillar === pillar.id);
    if (!firstService) return "";
    return `<a href="${firstService.slug}" style="color:#a78bfa;text-decoration:underline;margin-right:1rem;">${escapeHtml(pillar.title)}</a>`;
  })
    .filter(Boolean)
    .join("");

  html = replaceMeta(
    html,
    /<noscript>[\s\S]*?<\/noscript>/,
    `<noscript>
      <main style="background-color:#0a0a0c;color:#f1f5f9;padding:3rem 1.5rem;max-width:760px;margin:0 auto;font-family:system-ui,-apple-system,sans-serif;">
        <h1 style="font-size:2rem;margin-bottom:0.75rem;color:#c4b5fd;">${safeTitle}</h1>
        <p style="font-size:1.05rem;line-height:1.7;color:#94a3b8;">${safeDesc}</p>
        <nav aria-label="Nocturne pillars" style="margin-top:2rem;">
          <a href="/" style="color:#a78bfa;text-decoration:underline;margin-right:1rem;">Home</a>
          <a href="/explore" style="color:#a78bfa;text-decoration:underline;margin-right:1rem;">Explore All Doors</a>
          ${pillarLinks}
        </nav>
      </main>
    </noscript>`
  );

  return html;
}

function buildSitemapXml(routes: RouteSeo[]): string {
  const lastmod = new Date().toISOString().split("T")[0];
  const entries = [
    {
      route: "/",
      changefreq: "daily" as const,
      priority: 1.0,
    },
    ...routes,
  ];

  const urlNodes = entries
    .map(
      (entry) => `  <url>
    <loc>${SITE_BASE_URL}${entry.route === "/" ? "/" : entry.route}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority.toFixed(1)}</priority>
  </url>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9
    http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">
${urlNodes}
</urlset>
`;
}

function main() {
  const routes: RouteSeo[] = [
    ...STATIC_SEO_ROUTES.map((r) => ({
      route: r.path,
      title: r.title,
      description: r.description,
      keywords: r.keywords,
      changefreq: r.changefreq,
      priority: r.priority,
    })),
    ...LIVE_SERVICES.map((s) => ({
      route: s.slug,
      title: s.seo.title,
      description: s.seo.description,
      keywords: s.seo.keywords,
      changefreq: s.seo.changefreq,
      priority: s.seo.priority,
      appName: s.appName,
      schemaType: s.seo.schemaType,
    })),
  ];

  // Deduplicate by route just in case
  const uniqueRoutes = Array.from(
    new Map(routes.map((r) => [r.route, r])).values()
  );

  // 1. Write canonical sitemap.xml to client/public (and dist/public if built)
  const sitemapXml = buildSitemapXml(uniqueRoutes);
  if (fs.existsSync(CLIENT_PUBLIC)) {
    fs.writeFileSync(path.join(CLIENT_PUBLIC, "sitemap.xml"), sitemapXml, "utf8");
  }

  if (!fs.existsSync(TEMPLATE_PATH)) {
    console.log(`[generate-seo] Skipped per-route HTML (${TEMPLATE_PATH} not found). Updated client/public/sitemap.xml.`);
    return;
  }

  const baseHtml = fs.readFileSync(TEMPLATE_PATH, "utf8");
  fs.writeFileSync(path.join(DIST_PUBLIC, "sitemap.xml"), sitemapXml, "utf8");

  // 2. Generate dist/public/<route>/index.html for every canonical route
  let generated = 0;
  for (const entry of uniqueRoutes) {
    const cleanDir = entry.route.replace(/^\/+|\/+$/g, "");
    if (!cleanDir) continue;
    const targetDir = path.join(DIST_PUBLIC, cleanDir);
    fs.mkdirSync(targetDir, { recursive: true });
    fs.writeFileSync(
      path.join(targetDir, "index.html"),
      buildRouteHtml(baseHtml, entry),
      "utf8"
    );
    generated += 1;
  }

  console.log(
    `[generate-seo] Generated ${generated} per-route HTML shells and canonical sitemap.xml (${uniqueRoutes.length + 1} URLs).`
  );
}

main();
