import { catalogPagePath, parseCatalogListParams } from "@/lib/utils/catalog-list-params";
import { buildQueryString, readSingleSearchParam, type RouteSearchParams } from "@/lib/utils/query";
import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero, type PageHeroCrumb } from "@/components/layout/PageHero";
import { Container } from "@/components/layout/Container";
import { Tr } from "@/components/i18n/Tr";
import { listBrands, listPublicSettings } from "@/lib/api/public-api";
import { buildPublicMetadata } from "@/lib/seo/metadata";
import { toBrandListPath, toHomePath } from "@/lib/utils/routes";
import { readDefaultHeroAssets, readHeroSettings } from "@/lib/utils/page-hero";
import { resolveMediaUrl, toLegacyWpMediaUrl } from "@/lib/utils/format";
import { BrandListClient } from "./BrandListClient";
import { BrandListDefault } from "./BrandListDefault";
import type { Locale } from "@/i18n/locale";

type BrandListPageProps = {
  params: Promise<{ locale: string }>;
  searchParams?: Promise<RouteSearchParams>;
};

export async function generateMetadata({
  params,
  searchParams,
}: BrandListPageProps): Promise<Metadata> {
  const { locale } = (await params) as Awaited<typeof params> & { locale: Locale };
  setRequestLocale(locale);
  const t = await getTranslations("Catalog");
  const { page } = parseCatalogListParams((await searchParams) ?? {});
  return buildPublicMetadata({
    title: t("brandsSeoTitle"),
    description: t("brandsMetaDescription"),
    canonicalPath: catalogPagePath(toBrandListPath(locale), page),
    locale,
    languageAlternates: {
      vi: catalogPagePath(toBrandListPath("vi"), page),
      en: catalogPagePath(toBrandListPath("en"), page),
    },
  });
}

export default async function BrandListPage({ params, searchParams }: BrandListPageProps) {
  const { locale } = (await params) as Awaited<typeof params> & { locale: Locale };
  setRequestLocale(locale);
  const t = await getTranslations("Catalog");
  const query = (await searchParams) ?? {};
  const { page } = parseCatalogListParams(query);
  const requestedSize = Number(readSingleSearchParam(query.size));
  const size =
    Number.isInteger(requestedSize) && requestedSize > 0 && requestedSize <= 100
      ? requestedSize
      : 12;
  const sort = readSingleSearchParam(query.sort)?.trim() || "name:asc";
  const paginationHref = `${toBrandListPath(locale)}${buildQueryString({
    size: size === 12 ? undefined : size,
    sort: sort === "name:asc" ? undefined : sort,
  })}`;
  const [brandsResult, settingsResult] = await Promise.all([
    listBrands({ page, size, sort, lang: locale }),
    listPublicSettings(locale),
  ]);

  // Hero trang Thương hiệu: ưu tiên cấu hình admin (hero_brands_*), fallback mặc định theme.
  const heroSettings = readHeroSettings(settingsResult.data ?? [], "hero_brands");
  const defaultHero = readDefaultHeroAssets(settingsResult.data ?? []);
  const heroTitle = heroSettings.title ?? t("brandsTitle");
  const heroBgUrl = toLegacyWpMediaUrl(
    resolveMediaUrl(heroSettings.imageUrl?.trim()) || defaultHero.defaultBgUrl?.trim(),
  );
  const heroIllustrationUrl = toLegacyWpMediaUrl(
    resolveMediaUrl(heroSettings.illustrationUrl?.trim()) ||
      defaultHero.defaultIllustrationUrl?.trim(),
  );

  const heroBreadcrumb: PageHeroCrumb[] = [
    { label: "Bigbike.vn", href: toHomePath(locale) },
    { label: t("brandsTitle"), labelNode: <Tr ns="Catalog" k="brandsTitle" /> },
  ];

  return (
    <div>
      <PageHero
        focusId="hero_brands"
        title={heroTitle}
        titleNode={heroSettings.title ? heroTitle : <Tr ns="Catalog" k="brandsTitle" />}
        breadcrumb={heroBreadcrumb}
        bgUrl={heroBgUrl}
        illustrationUrl={heroIllustrationUrl}
        illustrationAlt={heroSettings.imageAlt ?? heroTitle}
      />

      <div id="main-content">
        <Container>
          <Suspense
            fallback={
              <BrandListDefault
                brands={brandsResult.data}
                pagination={brandsResult.pagination}
                locale={locale}
                paginationHref={paginationHref}
              />
            }
          >
            <BrandListClient
              initialQuery={{ page, size, sort, locale }}
              initialBrands={brandsResult.error ? undefined : brandsResult.data}
              initialPagination={brandsResult.pagination}
            />
          </Suspense>
        </Container>
      </div>
    </div>
  );
}
