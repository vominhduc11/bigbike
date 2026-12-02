import { resolveStoreHours } from "./store-hours";
import rawPages from "./static-pages.json";

// Metadata trang thông tin (chính sách, hướng dẫn…) cố định trong code.
// Trước đây các trang này do admin quản lý qua bảng `pages` (module Nội dung → Trang). Owner
// chốt (2026-06-24) gỡ hẳn phần quản lý Trang; nội dung freeze tại đây, không còn gọi backend.
// Bảo hành là ngoại lệ: thân bài đọc từ resource chính sách tại backend.
// Từ 2026-10-02, bảy mục mới chép phần SEO tương ứng vào nguồn tĩnh, gồm trang gộp
// Cung cấp dịch vụ/đổi trả/hoàn tiền; nguồn tư vấn Đổi trả ở backend vẫn giữ nguyên.

export type StaticPageRaw = {
  slug: string;
  title: string;
  titleEn: string | null;
  body: string;
  bodyEn: string | null;
  heroTitle: string | null;
  heroTitleEn: string | null;
  seoTitle: string | null;
  seoTitleEn: string | null;
  seoDescription: string | null;
  seoDescriptionEn: string | null;
  seoCanonicalUrl: string | null;
};

const PAGES = rawPages as Record<string, StaticPageRaw>;

export type LocalizedStaticPage = {
  slug: string;
  title: string;
  body: string;
  heroTitle: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  seoCanonicalUrl: string | null;
};

const isEn = (locale: string) => locale === "en";
const pick = (en: string | null, vi: string, locale: string): string =>
  isEn(locale) && en ? en : vi;
const pickN = (en: string | null, vi: string | null, locale: string): string | null =>
  isEn(locale) && en ? en : vi;
// Pages with a custom bilingual renderer must not fall back to Vietnamese HTML
// if a future route accidentally renders the generic body. An empty English
// body is an intentional omission; the route-specific renderer remains the
// source of truth for these pages.
const pickBody = (en: string | null, vi: string, locale: string): string =>
  isEn(locale) ? (en ?? "") : vi;

/** Trang thông tin tĩnh theo slug; null nếu slug không thuộc bộ đã đóng cứng. */
export function getStaticPage(slug: string, locale: string): LocalizedStaticPage | null {
  const p = PAGES[slug];
  if (!p) return null;
  return {
    slug: p.slug,
    title: pick(p.titleEn, p.title, locale),
    body:
      slug === "cach-do-size-trang-phuc"
        ? resolveStoreHours(pickBody(p.bodyEn, p.body, locale), locale)
        : pickBody(p.bodyEn, p.body, locale),
    heroTitle: pickN(p.heroTitleEn, p.heroTitle, locale),
    seoTitle: pickN(p.seoTitleEn, p.seoTitle, locale),
    seoDescription: pickN(p.seoDescriptionEn, p.seoDescription, locale),
    seoCanonicalUrl: p.seoCanonicalUrl,
  };
}

export function staticPageSlugs(): string[] {
  return Object.keys(PAGES);
}

// ── Trang Hướng dẫn (/huong-dan): bố cục lưới ô + 2 trang con, đóng cứng (trước ở guide_page_layout).
export type StaticGuideEntry = {
  pathSegment: string;
  pageSlug: string;
  icon: string;
  title: string;
  description: string;
};

const GUIDE = {
  heroTitleVi: "Hướng dẫn chọn size sản phẩm",
  heroTitleEn: "Product sizing guides",
  entries: [
    {
      pathSegment: "size-mu",
      pageSlug: "cach-do-size-dau",
      icon: "HardHat",
      titleVi: "Cách xác định size mũ bảo hiểm",
      titleEn: "How to choose helmet size",
      descriptionVi:
        "Cách đo vòng đầu, đọc bảng size và thử độ ôm để chọn mũ bảo hiểm moto vừa vặn.",
      descriptionEn:
        "Measure your head, read a motorcycle helmet size chart and check helmet fit before riding.",
    },
    {
      pathSegment: "size-trang-phuc",
      pageSlug: "cach-do-size-trang-phuc",
      icon: "Ruler",
      titleVi: "Cách đo size trang phục bảo hộ",
      titleEn: "How to choose clothing size",
      descriptionVi:
        "Cách đo tay, chân và cơ thể để chọn size găng tay, giày, áo giáp và quần giáp moto vừa vặn.",
      descriptionEn: "How to measure and choose sizes for gloves, boots, jackets, and pants.",
    },
  ],
} as const;

export type StaticGuideLayout = {
  heroTitle: string;
  entries: StaticGuideEntry[];
};

export function getGuideLayout(locale: string): StaticGuideLayout {
  const en = isEn(locale);
  return {
    heroTitle: en ? GUIDE.heroTitleEn : GUIDE.heroTitleVi,
    entries: GUIDE.entries.map((e) => ({
      pathSegment: e.pathSegment,
      pageSlug: e.pageSlug,
      icon: e.icon,
      title: en ? e.titleEn : e.titleVi,
      description: en ? e.descriptionEn : e.descriptionVi,
    })),
  };
}
