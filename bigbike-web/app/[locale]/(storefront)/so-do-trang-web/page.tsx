import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Container } from "@/components/layout/Container";
import Link from "@/i18n/StorefrontLink";
import type { Locale } from "@/i18n/locale";
import { buildPublicMetadata } from "@/lib/seo/metadata";
import { buildSitemap } from "@/lib/seo/sitemap";
import { getStaticPage } from "@/lib/content/static-pages";
import { toPagePath, translatePath } from "@/lib/utils/routes";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: Locale }> };

const sectionPatterns = {
  categories: /^\/(danh-muc|categories)\/[^/]+\/$/,
  brands: /^\/brands\/[^/]+\/$/,
  products: /^\/product\/[^/]+\/$/,
  articles: /^\/tin-tuc\/[^/]+\/$/,
} as const;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Sitemap");
  const vi = toPagePath("so-do-trang-web", "vi");
  const en = toPagePath("so-do-trang-web", "en");
  return buildPublicMetadata({
    title: t("title"),
    description: t("description"),
    canonicalPath: locale === "en" ? en : vi,
    languageAlternates: { vi, en },
    locale,
  });
}

export default async function SitemapPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Sitemap");
  const sitemap = await buildSitemap().catch((error) => {
    console.error("Không thể dựng đầy đủ sơ đồ trang", error);
    return null;
  });
  const pageNames = t.raw("pageNames") as Record<string, string>;
  const groups = new Map<string, { path: string; title: string }[]>();
  for (const { url } of sitemap?.entries ?? []) {
    const path = new URL(url).pathname;
    const isEnglish = path.startsWith("/en/");
    if (isEnglish !== (locale === "en") || path === toPagePath("so-do-trang-web", locale)) continue;
    const innerPath = isEnglish ? path.slice(3) : path;
    const group =
      Object.entries(sectionPatterns).find(([, match]) => match.test(innerPath))?.[0] ?? "pages";
    const pathLabel = innerPath.split("/").filter(Boolean).at(-1)?.replaceAll("-", " ");
    const viPath = translatePath(path, "vi");
    const policySlug = viPath.startsWith("/chinh-sach/") ? viPath.split("/")[2] : undefined;
    const title =
      sitemap?.titles.get(path) ??
      pageNames[viPath] ??
      (policySlug ? getStaticPage(policySlug, locale)?.title : undefined) ??
      pathLabel ??
      t("home");
    const items = groups.get(group) ?? [];
    items.push({ path, title });
    groups.set(group, items);
  }
  return (
    <div className="bb-heroless">
      <Container className="py-8 md:py-13 lg:py-18">
        <h1 className="mb-6 text-a1-title font-bold uppercase">{t("title")}</h1>
        {!sitemap ? (
          <p role="alert">{t("error")}</p>
        ) : groups.size === 0 ? (
          <p>{t("empty")}</p>
        ) : (
          ["pages", "categories", "brands", "products", "articles"].map((group) => {
            const items = groups.get(group);
            if (!items?.length) return null;
            return (
              <section key={group} className="mt-8">
                <h2 className="border-b border-border pb-2 text-a2-page font-bold">
                  {t(`groups.${group}`)}
                </h2>
                <ul className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map(({ path, title }) => (
                    <li key={path} className="border-b border-border">
                      <Link
                        href={path}
                        prefetch={false}
                        className="flex min-h-11 items-center py-2 hover:text-brand hover:underline"
                      >
                        {title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })
        )}
      </Container>
    </div>
  );
}
