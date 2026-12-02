import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero, type PageHeroCrumb } from "@/components/layout/PageHero";
import { Container } from "@/components/layout/Container";
import { listArticles, listPublicSettings } from "@/lib/api/public-api";
import { buildPublicMetadata } from "@/lib/seo/metadata";
import { resolveMediaUrl, toLegacyWpMediaUrl } from "@/lib/utils/format";
import { readDefaultHeroAssets, readHeroSettings } from "@/lib/utils/page-hero";
import { toArticleListPath, toHomePath } from "@/lib/utils/routes";
import { ArticleList } from "./ArticleList";
import { Tr } from "@/components/i18n/Tr";
import type { Locale } from "@/i18n/locale";
import { buildQueryString, readSingleSearchParam, type RouteSearchParams } from "@/lib/utils/query";

const DEFAULT_PAGE_SIZE = 12;

type ArticleListPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<RouteSearchParams>;
};

function readPageNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : fallback;
}

export async function generateMetadata({ params }: ArticleListPageProps): Promise<Metadata> {
  const { locale } = (await params) as Awaited<typeof params> & { locale: Locale };
  setRequestLocale(locale);
  const t = await getTranslations("Blog");
  return buildPublicMetadata({
    title: t("seoTitle"),
    description: t("metaDescription"),
    canonicalPath: toArticleListPath(locale),
    locale,
    languageAlternates: { vi: toArticleListPath("vi"), en: toArticleListPath("en") },
  });
}

export default async function ArticleListPage({ params, searchParams }: ArticleListPageProps) {
  const { locale } = (await params) as Awaited<typeof params> & { locale: Locale };
  setRequestLocale(locale);
  const query = await searchParams;
  const page = readPageNumber(readSingleSearchParam(query.page ?? query.paged), 1);
  const size = readPageNumber(readSingleSearchParam(query.size), DEFAULT_PAGE_SIZE);
  const q = readSingleSearchParam(query.q)?.trim() || undefined;
  const t = await getTranslations("Blog");

  const [settingsResult, articlesResult] = await Promise.all([
    listPublicSettings(locale),
    listArticles({
      page,
      size,
      q,
      sort: "publishedAt:desc",
      lang: locale,
      translatedOnly: locale === "en",
    }),
  ]);

  const heroSettings = readHeroSettings(settingsResult.data ?? [], "hero_news");
  const defaultHero = readDefaultHeroAssets(settingsResult.data ?? []);
  const heroTitle = heroSettings.title ?? t("title");
  const heroBgUrl = toLegacyWpMediaUrl(
    resolveMediaUrl(heroSettings.imageUrl?.trim()) || defaultHero.defaultBgUrl?.trim(),
  );
  const heroIllustrationUrl = toLegacyWpMediaUrl(
    resolveMediaUrl(heroSettings.illustrationUrl?.trim()) ||
      defaultHero.defaultIllustrationUrl?.trim(),
  );
  const heroBreadcrumb: PageHeroCrumb[] = [
    { label: "Bigbike.vn", href: toHomePath(locale) },
    { label: t("breadcrumb"), labelNode: <Tr ns="Blog" k="breadcrumb" /> },
  ];
  const filterQuery = buildQueryString({ size: size === DEFAULT_PAGE_SIZE ? undefined : size, q });

  return (
    <div>
      <PageHero
        focusId="hero_news"
        title={heroTitle}
        titleNode={heroSettings.title ? undefined : <Tr ns="Blog" k="title" />}
        breadcrumb={heroBreadcrumb}
        bgUrl={heroBgUrl}
        illustrationUrl={heroIllustrationUrl}
        illustrationAlt={heroSettings.imageAlt ?? heroTitle}
      />

      <div id="main-content">
        <Container>
          <ArticleList
            result={articlesResult}
            baseHref={`${toArticleListPath(locale)}${filterQuery}`}
            showIntro={!q}
          />
        </Container>
      </div>
    </div>
  );
}
