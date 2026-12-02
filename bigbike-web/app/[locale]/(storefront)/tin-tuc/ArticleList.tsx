import { getTranslations } from "next-intl/server";
import { ArticleCard } from "@/components/content/ArticleCard";
import { CatalogPagination } from "@/components/catalog/CatalogPagination";
import type { Article, ListResult } from "@/lib/contracts/public";

export async function ArticleList({
  result: { data: articles, pagination, error },
  baseHref,
  showIntro,
}: {
  result: ListResult<Article>;
  baseHref: string;
  showIntro: boolean;
}) {
  const t = await getTranslations("Blog");

  return (
    <>
      {showIntro ? (
        <div className="pb-15 text-a4-content leading-relaxed text-foreground">
          <p className="m-0 text-justify">{t("contentTop")}</p>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
        <div className="min-w-0 md:col-span-12">
          {articles.length === 0 ? (
            <p className="border border-border bg-card p-4 text-a4-content text-muted-foreground">
              {t(error ? "listLoadFailed" : "listEmpty")}
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {articles.map((article) => (
                  <ArticleCard key={article.id} article={article} />
                ))}
              </div>
              {pagination ? (
                <CatalogPagination
                  page={pagination.page}
                  totalPages={pagination.totalPages}
                  baseHref={baseHref}
                />
              ) : null}
            </>
          )}
        </div>
      </div>

      {showIntro ? (
        <div className="pb-15 pt-25 text-a4-content leading-relaxed text-foreground">
          <p className="m-0 text-justify">{t("contentBottom")}</p>
        </div>
      ) : null}
    </>
  );
}
