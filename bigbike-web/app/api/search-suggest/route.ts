import { NextResponse } from "next/server";
import type { ProductPrice } from "@/lib/contracts/public";
import { env } from "@/env";
import { backendRequestHeaders, passthroughBackendError } from "@/lib/api/backend-proxy";

export const dynamic = "force-dynamic";

const BACKEND = env.BIGBIKE_API_BASE_URL ?? env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";

type ProductSummary = {
  id: string;
  slug: string;
  slugEn?: string | null;
  name: string;
  price?: Partial<ProductPrice> | null;
  image?: { url?: string } | null;
};

type ArticleSummary = {
  id: string;
  slug: string;
  slugEn?: string | null;
  title: string;
  category?: { name: string } | null;
  coverImage?: { url?: string } | null;
};

const EMPTY = { products: [] as ProductSummary[], articles: [] as ArticleSummary[] };
const DEFAULT_LIMIT = 6;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const lang = searchParams.get("lang")?.trim() || "";
  if (q.length < 1) return NextResponse.json(EMPTY);

  try {
    const url = new URL(`${BACKEND}/api/v1/search-suggest`);
    url.searchParams.set("q", q);
    url.searchParams.set("limit", String(DEFAULT_LIMIT));
    if (lang) url.searchParams.set("lang", lang);

    const res = await fetch(url.toString(), {
      cache: "no-store",
      headers: backendRequestHeaders(req),
    });

    if (!res.ok) return passthroughBackendError(res);

    const json = (await res.json()) as {
      data?: {
        products?: ProductSummary[];
        articles?: ArticleSummary[];
      };
    };

    return NextResponse.json(
      {
        products: (json.data?.products ?? []).slice(0, 5),
        articles: (json.data?.articles ?? []).slice(0, 5),
      },
      { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } },
    );
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "SEARCH_UNAVAILABLE",
          message: "Search suggestions are temporarily unavailable.",
        },
      },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
