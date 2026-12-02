import { buildSitemap } from "@/lib/seo/sitemap";

export const dynamic = "force-dynamic";

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export async function GET() {
  try {
    const { entries } = await buildSitemap();
    const rows = entries.map(({ url, alternates, lastModified, changeFrequency, priority }) => {
      const links = Object.entries(alternates?.languages ?? {}).map(
        ([language, href]) =>
          `<xhtml:link rel="alternate" hreflang="${escapeXml(language)}" href="${escapeXml(String(href))}" />`,
      );
      const modified = lastModified instanceof Date ? lastModified.toISOString() : lastModified;
      return [
        "<url>",
        `<loc>${escapeXml(url)}</loc>`,
        ...links,
        modified && `<lastmod>${escapeXml(modified)}</lastmod>`,
        changeFrequency && `<changefreq>${changeFrequency}</changefreq>`,
        priority != null && `<priority>${priority}</priority>`,
        "</url>",
      ]
        .filter(Boolean)
        .join("\n");
    });
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
      ...rows,
      "</urlset>",
    ].join("\n");
    const body = new TextEncoder().encode(xml);
    return new Response(body, {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Content-Length": String(body.byteLength),
        "Cache-Control": "no-transform, max-age=0, s-maxage=60",
      },
    });
  } catch (error) {
    console.error("Không thể dựng đầy đủ sitemap XML", error);
    return new Response(null, {
      status: 503,
      headers: { "Cache-Control": "no-store", "Retry-After": "60" },
    });
  }
}
