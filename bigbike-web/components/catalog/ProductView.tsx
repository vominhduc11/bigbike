"use client";

import { getStoreHours } from "@/lib/content/store-hours";

import { Fragment, useEffect, useState, type ReactNode } from "react";
import Link from "@/i18n/StorefrontLink";
import { useLocale, useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { listPublicSettings } from "@/lib/api/public-api";
import { queryKeys } from "@/lib/query/keys";
import { toHomePath } from "@/lib/utils/routes";

import { PurchaseSection } from "@/components/catalog/PurchaseSection";
import {
  LText,
  LocalizedContentProvider,
  useLocalizedField,
} from "@/components/i18n/LocalizedContent";
import { Tr } from "@/components/i18n/Tr";
import {
  ProductContentBottom,
  ProductDescriptionTab,
  ProductFaqs,
  ProductProsCons,
  ProductSpecsTable,
  ProductVideosSection,
} from "@/components/catalog/ProductLocalizedParts";
import {
  ProductDescriptionBlocks,
  ProductSizeGuideSection,
  ProductSuitabilitySection,
} from "@/components/catalog/ProductDescriptionBlocks";
import { FeaturedSpecsBar } from "@/components/catalog/FeaturedSpecsBar";
import { ProductSwiper } from "@/components/catalog/ProductSwiper";
import { ReadingProgressBar } from "@/components/catalog/ReadingProgressBar";
import { ReviewsSection } from "@/components/catalog/ReviewsSection";
import { WriteReviewDialog } from "@/components/catalog/WriteReviewDialog";
import { RecentlyViewedSection } from "@/components/catalog/RecentlyViewedSection";
import { ProductContactCta } from "@/components/catalog/ProductContactCta";
import { DiscontinuedProductOverview } from "@/components/catalog/DiscontinuedProductOverview";
import { DiscontinuedSuggestions } from "@/components/catalog/DiscontinuedSuggestions";
import { MobilePdpAnchorNav, type AnchorNavItem } from "@/components/catalog/MobilePdpAnchorNav";
import { PdpSectionHeading, PDP_SECTION_SEP } from "@/components/catalog/product-view/PdpSection";
import {
  buildTrustItems,
  ProductTrustCard,
} from "@/components/catalog/product-view/ProductTrustCard";
import { trackViewItem, type Ga4List } from "@/lib/analytics";
import type { RecentProduct } from "@/lib/recently-viewed";
import type {
  CategorySummary,
  DescriptionBlock,
  Product,
  PublicSiteSetting,
} from "@/lib/contracts/public";
import type { Locale } from "@/i18n/locale";
import { safeArray, safeText } from "@/lib/utils/format";
import { pickSetting } from "@/lib/utils/settings";
import { sanitizeRichHtml } from "@/lib/utils/html";
import { LocalizedLink } from "@/components/i18n/LocalizedLink";

type ProductViewProps = {
  product: Product;
  initialVariantId?: string;
  fallback?: boolean;
  /** Site settings for the bottom contact band + trust block NAP. Public PDP passes
   *  server-fetched settings; live-preview fetches the same public endpoint client-side
   *  so Hotline/Địa chỉ match the live page. */
  settings: PublicSiteSetting[];
  /** Danh mục hiện tại và các danh mục cha, đã resolve theo ngôn ngữ của trang. */
  breadcrumbCategories?: CategorySummary[];
  /**
   * Live-preview mode (admin editor iframe). Skips sections that fetch by a
   * real product id or have browser side effects — reviews + "recently viewed"
   * — and the locale-switch provider, since the previewed product is an unsaved
   * draft already resolved to the chosen locale by the backend dry-run.
   */
  previewMode?: boolean;
  /** Ranked active alternatives for a discontinued product's retained PDP. */
  discontinuedSuggestions?: Product[];
};

/**
 * "Sản phẩm tương tự"/"Phụ kiện" — mảng `relatedProducts`/`accessoryProducts` cũng resolve
 * theo locale ở backend (`toDomainListItem`, cùng field mỗi sản phẩm con). Cùng lý do trên,
 * phải đọc `useLocalizedField` trong một component con nằm trong provider, không phải ở
 * thân `ProductView`.
 */
function LocalizedProductSwiper({
  field,
  viProducts,
  currentProductId,
  analyticsList,
}: {
  field: "relatedProducts" | "accessoryProducts";
  viProducts: Product[];
  currentProductId: string;
  analyticsList: Ga4List;
}) {
  const locale = useLocale() as Locale;
  const enProducts = useLocalizedField<Product[]>(field);
  const products = safeArray(locale === "en" ? (enProducts ?? viProducts) : viProducts).filter(
    (p) => p.id !== currentProductId,
  );
  return <ProductSwiper products={products} autoHeight analyticsList={analyticsList} />;
}

/**
 * Presentational body of the product detail page. Shared 1:1 by the public PDP
 * (`app/product/[slug]/page.tsx`) and the admin live-preview iframe
 * (`app/preview/product/page.tsx`) so the preview is byte-faithful to what
 * customers see. SEO concerns (metadata, JSON-LD) stay in the server page; this
 * component owns only the visible body.
 */

/**
 * Dòng tin cậy MOBILE thay chỗ breadcrumb (breadcrumb ẩn <768px) — logic y hệt bản gốc trên
 * tên sản phẩm (PurchaseSection). Tách thành component riêng (không gọi hook thẳng trong
 * ProductView) vì `useLocalizedField` cần đứng DƯỚI LocalizedContentProvider trong cây React
 * để đọc đúng context bản EN — ProductView là cha của Provider nên gọi hook ở đó luôn ra rỗng.
 */
function MobileTrustLine({ product }: { product: Product }) {
  const locale = useLocale() as Locale;
  const enTrustHtml = useLocalizedField<string>("trustBadges");
  const trustBadgesResolvedHtml =
    locale === "en" ? (enTrustHtml ?? product.trustBadges ?? "") : (product.trustBadges ?? "");
  const hasTrustBadges = trustBadgesResolvedHtml.trim().length > 0;

  return (
    <div className="pt-4 md:hidden" aria-hidden={hasTrustBadges ? undefined : true}>
      {hasTrustBadges ? (
        <div
          className="mb-4 leading-none [&_*]:leading-none [&_a]:text-inherit! [&_p]:mb-0"
          dangerouslySetInnerHTML={{
            __html: sanitizeRichHtml(trustBadgesResolvedHtml, { allowInlineStyles: true }),
          }}
        />
      ) : null}
    </div>
  );
}

export function ProductView({
  product,
  initialVariantId,
  fallback = false,
  settings,
  breadcrumbCategories = [],
  previewMode = false,
  discontinuedSuggestions = [],
}: ProductViewProps) {
  const locale = useLocale() as Locale;
  const tProduct = useTranslations("Product");
  const tA11y = useTranslations("A11y");

  // Active products are tracked by PurchaseSection, which knows the selected GMC variant.
  // Discontinued pages have no buy box, so their initial view remains here.
  useEffect(() => {
    if (previewMode || !product.discontinued) return;
    trackViewItem(product);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id, product.discontinued, previewMode]);

  // Fetch site settings client-side using the active locale to ensure we get English translations of
  // static fields (hours, address, zalo) when locale = "en". `initialData` chỉ gán cho key `vi`
  // (locale mặc định, đúng bản server đã render) — nếu gán tĩnh cho MỌI key, react-query coi luôn
  // bản `vi` đó là "fresh" cho cả key `en` trong suốt `staleTime` (5 phút) và KHÔNG fetch lại, khiến
  // giờ mở cửa/địa chỉ/Zalo kẹt tiếng Việt dù đã đổi sang tiếng Anh.
  const { data: freshSettingsResult } = useQuery({
    queryKey: queryKeys.publicSettingsResult(locale),
    queryFn: () => listPublicSettings(locale),
    initialData: { data: settings, error: null },
    staleTime: 5 * 60 * 1000,
  });
  const activeSettings = freshSettingsResult?.data ?? settings;

  const name = safeText(product.name, tProduct("fallbackShortName"));

  // Nhãn cho thanh nhảy-mục MOBILE (anchor nav tổng ở đầu nội dung).
  const tTab = useTranslations("Product.tabs");

  // Business NAP — same key set as footer / contact page so the bottom contact
  // band shows site-wide values (consistent local-SEO). Live-preview also loads
  // these (client fetch) so the trust block + contact band match the live page.
  const siteName = pickSetting(activeSettings, ["site_name"]) || "BigBike";
  const contactAddress = pickSetting(activeSettings, ["contact_address", "address"]);
  const hotline = pickSetting(activeSettings, ["hotline", "phone"]);
  const zaloUrl = pickSetting(activeSettings, ["zalo_url"]);
  const zaloDisplay = pickSetting(activeSettings, ["zalo_display"]);
  const hoursWeekday = getStoreHours(locale).weekday;
  const hoursWeekend = [getStoreHours(locale).weekend, getStoreHours(locale).holiday].join(" · ");
  // Khối cam kết dưới nút mua hàng (V232) + dải tin cậy trên tên sản phẩm (V233) giờ quản theo
  // TỪNG sản phẩm (product.commitments / product.trustBadges) — PurchaseSection tự đọc thẳng
  // từ product, không còn lấy từ settings.
  const gallery = safeArray(product.gallery);
  // Canonical layout (PDP_CONTENT_GUIDE §0b): "Phù hợp với ai" (#7) và "Bảng size" (#8) là SECTION RIÊNG,
  // thứ tự CỐ ĐỊNH ngay sau Ưu/Nhược điểm + Sản phẩm liên quan — KHÔNG để admin chèn lẫn giữa mô tả.
  // Từ V327/V328, backend không còn trả 2 loại này bên trong descriptionBlocks — đọc thẳng field riêng.
  const descBlocks = safeArray(product.descriptionBlocks) as DescriptionBlock[];
  const suitabilitySection = product.suitabilitySection ?? null;
  const sizeGuideSection = product.sizeGuideSection ?? null;
  // "Dán mã HTML" cho Thông số kỹ thuật (V255) — HTML là nguồn render duy nhất.
  const specsHtml = product.specifications?.trim() ? product.specifications : "";
  // "Dán mã HTML" cho Ô số liệu nổi bật (V256) — HTML là nguồn render duy nhất.
  const specStatsResolvedHtml = product.specStats?.trim() ? product.specStats : "";
  const faqs = safeArray(product.faqs);
  const videos = safeArray(product.videos);
  const related = safeArray(product.relatedProducts).filter((p) => p.id !== product.id);
  const accessories = safeArray(product.accessoryProducts).filter((p) => p.id !== product.id);
  const rating = product.rating ?? null;
  const ratingCount = product.ratingCount ?? null;

  const descriptionHtml = product.description
    ? sanitizeRichHtml(product.description, {
        rewriteMediaUrls: true,
        locale: locale as "vi" | "en",
      })
    : "";
  const contentBottomHtml = product.contentBottom
    ? sanitizeRichHtml(product.contentBottom, {
        rewriteMediaUrls: true,
        locale: locale as "vi" | "en",
      })
    : "";
  // "Quick Answer" (trả lời nhanh, V300) — đoạn tóm tắt AIO, blockquote #3 ngay sau Specs Dashboard.
  const quickAnswer = safeText(product.quickAnswerSummary, "");

  // "Mô tả / Tính năng" (#4) chỉ gồm phần mô tả thuần (đã tách Phù hợp với ai · Bảng size ra khối riêng).
  const hasDescription = descBlocks.length > 0 || Boolean(descriptionHtml);

  // Ưu/Nhược điểm (V251): tách RA khỏi mô tả — KHỐI RIÊNG cố định ngay dưới mô tả, NGOÀI tab (nguồn
  // product_highlights). Schema.org positiveNotes/negativeNotes suy ra từ đây (json-ld).
  const positiveNotes = safeArray(product.positiveNotes);
  const negativeNotes = safeArray(product.negativeNotes);

  const primaryCategory = product.category ?? product.categories?.[0] ?? null;
  const category =
    primaryCategory &&
    primaryCategory.slug !== "chua-phan-loai" &&
    primaryCategory.slug !== "uncategorized" &&
    primaryCategory.visible !== false &&
    primaryCategory.deleted !== true
      ? primaryCategory
      : null;
  const visibleBreadcrumbCategories =
    breadcrumbCategories.length > 0 ? breadcrumbCategories : category ? [category] : [];

  const recentRecord: RecentProduct = {
    id: product.id,
    slug: product.slug,
    name: product.name,
    price: product.price?.retailPrice ?? null,
    ...(product.price?.variantPriceSummary && { pricing: product.price }),
    discontinued: product.discontinued,
    imageUrl: product.image?.url ?? gallery[0]?.image?.url ?? null,
    categoryName: category?.name ?? null,
    rating: product.rating ?? null,
    ratingCount: product.ratingCount ?? null,
  };

  // Mọi khối tự hiện khi CÓ nội dung (đã gỡ chức năng "Hiển thị trên web" — không còn bật/tắt từng phần).
  const showSpecs = Boolean(specsHtml);
  const showFaqs = faqs.length > 0;
  const showVideos = videos.length > 0;
  const showReviews = !previewMode;
  const showProsCons = positiveNotes.length > 0 || negativeNotes.length > 0;
  const showRelated = related.length > 0;
  const showAccessories = accessories.length > 0;
  const showSuitability = Boolean(suitabilitySection?.html?.trim());
  const showSizeGuide = Boolean(sizeGuideSection?.html?.trim());

  // Trust block "Mua tại BigBike.vn" (#12) — lưới Giá/Kho realtime + Cam kết (cùng nguồn
  // product.commitments với khối dưới nút mua) + footer liên hệ (xem product-view/ProductTrustCard).
  // Tự ẩn khi rỗng cả ba. Tiêu đề dùng CHUNG <PdpSectionHeading> như mọi section khác (huy hiệu
  // "Chính hãng" ở slot `end` cùng hàng) — tự vẽ bên TRONG ProductTrustCard, không lặp lại ở đây.
  const [choiceId, setChoiceId] = useState<string | null>(initialVariantId ?? null);
  const trustItems = product.discontinued
    ? []
    : buildTrustItems({ product, previewMode, choiceId });
  const hasTrustContact = Boolean(hotline || contactAddress);
  const hasTrustCommitments = safeArray(product.commitments).some((c) => c.title);
  const trustCard =
    trustItems.length > 0 || hasTrustContact || hasTrustCommitments ? (
      <ProductTrustCard
        items={trustItems}
        viCommitments={safeArray(product.commitments)}
        hotline={hotline}
        zaloDisplay={zaloDisplay}
        zaloUrl={zaloUrl}
        contactAddress={contactAddress}
        hoursWeekday={hoursWeekday}
        hoursWeekend={hoursWeekend}
      />
    ) : null;

  // Thanh nhảy-mục MOBILE (anchor nav tổng) — đặt ở đầu phần nội dung, phủ TOÀN BỘ section theo đúng thứ
  // tự trang (PDP_CONTENT_GUIDE §0b). Mỗi mục cuộn tới id tương ứng — mọi khối đều flat (id "pdp-*" /
  // "reviews"), không còn cụm widget tab riêng cho mobile. Tự bỏ mục khi section rỗng.
  const anchorItems: AnchorNavItem[] = [];
  if (hasDescription) anchorItems.push({ id: "pdp-description", label: tTab("description") });
  if (showSizeGuide) anchorItems.push({ id: "pdp-sizeguide", label: tTab("size") });
  if (showSpecs) anchorItems.push({ id: "pdp-specifications", label: tTab("specs") });
  if (showFaqs) anchorItems.push({ id: "pdp-faqs", label: tTab("faqs") });
  if (showVideos) anchorItems.push({ id: "pdp-videos", label: tTab("videos") });
  if (showReviews) anchorItems.push({ id: "reviews", label: tTab("reviews") });

  // Thứ tự CỐ ĐỊNH các section body theo canonical layout (PDP_CONTENT_GUIDE §0b — sơ đồ "thứ tự đầy đủ
  // trang sản phẩm" của chủ shop): Tính năng chi tiết (Mô tả) → Ưu/Nhược + Sản phẩm tương tự → Phù hợp với
  // ai → Bảng size → Thông số kỹ thuật → FAQ → Video → Đánh giá → Trust → Phụ kiện. Mọi khối render FLAT,
  // GIỐNG HỆT NHAU trên cả desktop lẫn mobile (đã bỏ widget tab gộp — anchor nav đầu trang đã đủ để nhảy
  // nhanh tới từng mục). "Sản phẩm đã xem gần đây" render riêng.
  const bodyOrder = [
    "description",
    "prosConsRelated",
    "suitability",
    "sizeGuide",
    "specifications",
    "faqs",
    "videos",
    "reviews",
    "trust",
    "accessories",
  ];

  // Các section body — render theo thứ tự cố định ở trên.
  const bodyNodes: Record<string, ReactNode> = {};

  // "Tính năng chi tiết" (#4) — khối flat hiển thị CẢ desktop lẫn mobile (đã tách khỏi widget tab).
  if (hasDescription) {
    bodyNodes.description = (
      <div
        key="description"
        id="pdp-description"
        data-analytics-section="description"
        className={`scroll-mt-[var(--bb-header-height)] ${PDP_SECTION_SEP}`}
      >
        <ProductDescriptionBlocks
          blocks={descBlocks}
          fallback={<ProductDescriptionTab viHtml={descriptionHtml} />}
        />
      </div>
    );
  }

  // Ưu/Nhược điểm (V251) + Sản phẩm tương tự gộp MỘT section chung (ngoài tab) — 2 phần liên quan nhau.
  // Một vạch hairline ở ĐẦU section (không có vạch ngăn giữa 2 phần → đọc liền mạch "nhược điểm → xem
  // lựa chọn khác"). Mỗi phần tự ẩn khi rỗng; cả section ẩn khi cả hai rỗng. Hiện trên CẢ desktop lẫn
  // mobile (không nằm trong widget tab). Carousel dùng chung nhịp section (tiêu đề căn trái) như mọi khối.
  if (showProsCons || showRelated) {
    bodyNodes.prosConsRelated = (
      <div
        key="prosConsRelated"
        id="pdp-proscons"
        className={`scroll-mt-[var(--bb-header-height)] ${PDP_SECTION_SEP}`}
      >
        <section>
          {showProsCons ? (
            <>
              <PdpSectionHeading title={<Tr ns="Product" k="prosConsTitle" />} />
              <ProductProsCons positiveNotes={positiveNotes} negativeNotes={negativeNotes} />
            </>
          ) : null}
          {showRelated ? (
            <div className={showProsCons ? "mt-8 max-md:mt-6" : ""}>
              {showProsCons ? (
                // Câu dẫn nối — biến 2 phần thành MỘT mạch: khách vừa đọc nhược điểm/giá → mời xem lựa
                // chọn khác NGAY trong cùng khối (giữ ở lại site). Thay tiêu đề lớn "Sản phẩm tương tự"
                // (vốn đọc thành chủ đề tách biệt). Khi KHÔNG có ưu/nhược điểm thì dùng tiêu đề thường.
                <p className="!mb-0 flex items-start gap-2 text-a4-content font-medium text-foreground">
                  <span aria-hidden className="font-bold text-brand">
                    →
                  </span>
                  <Tr ns="Product" k="relatedBridge" />
                </p>
              ) : (
                <PdpSectionHeading title={<Tr ns="Product" k="relatedTitle" />} />
              )}
              <LocalizedProductSwiper
                field="relatedProducts"
                viProducts={related}
                currentProductId={product.id}
                analyticsList={{ id: "related_products", name: "Sản phẩm tương tự" }}
              />
            </div>
          ) : null}
        </section>
      </div>
    );
  }

  // "Phù hợp với ai" (#7) — SECTION riêng ngay sau cụm Ưu/Nhược + Sản phẩm liên quan. Hiện cả desktop lẫn
  // mobile (NGOÀI widget tab, như prosConsRelated). Tiêu đề lấy từ chính khối (admin nhập).
  if (showSuitability) {
    bodyNodes.suitability = (
      <div
        key="suitability"
        id="pdp-suitability"
        className={`scroll-mt-[var(--bb-header-height)] ${PDP_SECTION_SEP}`}
      >
        <section>
          <ProductSuitabilitySection section={suitabilitySection} />
        </section>
      </div>
    );
  }

  // "Bảng size" (#8) — SECTION riêng ngay sau "Phù hợp với ai".
  if (showSizeGuide) {
    bodyNodes.sizeGuide = (
      <div
        key="sizeGuide"
        id="pdp-sizeguide"
        className={`scroll-mt-[var(--bb-header-height)] ${PDP_SECTION_SEP}`}
      >
        <section>
          <ProductSizeGuideSection section={sizeGuideSection} />
        </section>
      </div>
    );
  }

  // Thông số kỹ thuật / FAQ / Video — khối flat, hiện GIỐNG HỆT NHAU trên cả desktop lẫn mobile (đã bỏ
  // widget tab gộp riêng mobile). `id` khớp với anchorItems ở trên để anchor nav mobile nhảy tới đúng chỗ.
  if (showSpecs) {
    bodyNodes.specifications = (
      <div
        key="specifications"
        id="pdp-specifications"
        data-analytics-section="specifications"
        className={`scroll-mt-[var(--bb-header-height)] ${PDP_SECTION_SEP}`}
      >
        <section>
          <PdpSectionHeading title={<Tr ns="Product" k="specifications" />} />
          <ProductSpecsTable viSpecsHtml={specsHtml} />
        </section>
      </div>
    );
  }

  if (showFaqs) {
    bodyNodes.faqs = (
      <div
        key="faqs"
        id="pdp-faqs"
        className={`scroll-mt-[var(--bb-header-height)] ${PDP_SECTION_SEP}`}
      >
        <section>
          <PdpSectionHeading title={<Tr ns="Product" k="faqs" />} />
          <ProductFaqs viFaqs={faqs} />
        </section>
      </div>
    );
  }

  if (showVideos) {
    bodyNodes.videos = (
      <div
        key="videos"
        id="pdp-videos"
        data-analytics-section="video"
        className={`scroll-mt-[var(--bb-header-height)] ${PDP_SECTION_SEP}`}
      >
        <section>
          <PdpSectionHeading title={<Tr ns="Product" k="videos" />} />
          <ProductVideosSection videos={videos} />
        </section>
      </div>
    );
  }

  // Đánh giá tự mang <section id="reviews"> + tiêu đề riêng (xem ReviewsSection) — không cần bọc thêm.
  if (showReviews) {
    bodyNodes.reviews = <ReviewsSection productId={product.id} />;
  }

  if (trustCard) {
    bodyNodes.trust = (
      <div
        key="trust"
        id="pdp-trust"
        data-analytics-section="commitments"
        className={`scroll-mt-[var(--bb-header-height)] ${PDP_SECTION_SEP}`}
      >
        <section>{trustCard}</section>
      </div>
    );
  }

  if (showAccessories) {
    // Cùng nhịp section như "Sản phẩm tương tự" — tiêu đề căn trái + vạch hairline, đồng đều toàn trang.
    bodyNodes.accessories = (
      <div
        key="accessories"
        id="pdp-accessories"
        className={`scroll-mt-[var(--bb-header-height)] ${PDP_SECTION_SEP}`}
      >
        <section>
          <PdpSectionHeading title={<Tr ns="Product" k="crossSellTitle" />} />
          <LocalizedProductSwiper
            field="accessoryProducts"
            viProducts={accessories}
            currentProductId={product.id}
            analyticsList={{ id: "accessory_products", name: "Phụ kiện đi kèm" }}
          />
        </section>
      </div>
    );
  }

  const overview = product.discontinued ? (
    <DiscontinuedProductOverview
      product={product}
      gallery={gallery}
      zaloUrl={zaloUrl || undefined}
      hasSuggestions={discontinuedSuggestions.length > 0}
    />
  ) : (
    <PurchaseSection
      key={`${product.id}:${initialVariantId ?? "default"}`}
      product={product}
      initialVariantId={initialVariantId}
      onChoiceChange={setChoiceId}
      fallback={fallback}
      gallery={gallery}
      rating={rating}
      ratingCount={ratingCount}
      zaloUrl={zaloUrl || undefined}
      previewMode={previewMode}
    />
  );

  const inner = (
    <div
      id="main-content"
      className="bb-product-page bb-heroless"
      data-analytics-product-id={product.id}
      data-analytics-product-name={product.name}
      data-analytics-product-brand={product.brand?.name || undefined}
      data-analytics-product-category={product.category?.name || undefined}
    >
      {/* Vạch tiến độ đọc — chỉ mobile (khớp mockup). Fixed top nên vị trí trong DOM
          không ảnh hưởng; đặt đầu khối cho dễ thấy. */}
      <ReadingProgressBar />
      <div className="mx-auto w-full max-w-300 px-4">
        <nav
          className="hidden py-8 text-a5-meta text-muted-foreground md:block"
          aria-label={tA11y("breadcrumbNav")}
        >
          <ol className="m-0 flex list-none flex-wrap items-center gap-1 p-0">
            <li>
              <Link
                href={toHomePath(locale as "vi" | "en")}
                className="font-semibold hover:text-brand"
              >
                <span property="name">{locale === "en" ? "Home" : "Trang chủ"}</span>
              </Link>
            </li>
            {visibleBreadcrumbCategories.map((breadcrumbCategory) => (
              <Fragment key={breadcrumbCategory.id}>
                <li aria-hidden>/</li>
                <li>
                  <LocalizedLink
                    kind="category"
                    viSlug={breadcrumbCategory.slug}
                    enSlug={breadcrumbCategory.slugEn}
                    className="font-semibold hover:text-brand"
                  >
                    <span property="name">{breadcrumbCategory.name}</span>
                  </LocalizedLink>
                </li>
              </Fragment>
            ))}
            <li aria-hidden>/</li>
            <li>
              <span>
                <LText field="name">{name}</LText>
              </span>
            </li>
          </ol>
        </nav>

        {!product.discontinued ? <MobileTrustLine product={product} /> : null}

        <div id="pdp-overview">{overview}</div>

        {product.discontinued ? (
          <div className="space-y-8 pt-8 md:space-y-10 md:pt-10">
            <DiscontinuedSuggestions products={discontinuedSuggestions} />
            <p className="m-0 text-a5-meta leading-relaxed text-muted-foreground">
              {tProduct("safetyDisclaimer")}
            </p>
          </div>
        ) : null}

        {/* Modal viết đánh giá — mount MỘT lần cho cả PDP. Mọi nút "Viết đánh giá"
            (khối mua hàng trên + khối đánh giá dưới) đều mở modal này thay vì cuộn
            xuống form inline. Bỏ qua ở chế độ xem trước (sản phẩm nháp chưa có id). */}
        {!previewMode && <WriteReviewDialog productId={product.id} />}

        {/* #2 Specs Dashboard (V235) — tối đa 4 ô số liệu nổi bật ngay dưới khu vực mua hàng.
            "Đòn chốt" bán hàng. Khối ngoài tab → tự ẩn khi không có ô nào (không gate visibility). */}
        <FeaturedSpecsBar viStatsHtml={specStatsResolvedHtml} />

        {/* #3 Quick Answer (V300) — đoạn tóm tắt AIO 40–60 từ để Google/AI trích dẫn. Blockquote ngay
            sau Specs Dashboard, trước "Tính năng chi tiết". Tự ẩn khi rỗng, không gate visibility. */}
        {quickAnswer ? (
          <section className="my-10">
            <blockquote className="border-l-4 border-brand bg-muted px-5 py-4 text-a4-content leading-relaxed text-foreground">
              <LText field="quickAnswerSummary">{quickAnswer}</LText>
            </blockquote>
          </section>
        ) : null}

        {/* Thanh nhảy-mục MOBILE (anchor nav tổng) — nổi vào sau khi khu mua hàng (#pdp-overview) cuộn khỏi
            tầm nhìn, phủ TOÀN BỘ section theo đúng thứ tự trang. Tự ẩn trên desktop (component có md:!hidden).
            Chỉ hiện khi có từ 2 mục trở lên. */}
        {anchorItems.length > 1 && (
          <MobilePdpAnchorNav items={anchorItems} triggerSelector="#pdp-overview" />
        )}

        {/* Body sections — render theo thứ tự canonical (PDP_CONTENT_GUIDE §0b), GIỐNG HỆT NHAU trên cả
            desktop lẫn mobile (không còn cụm widget tab riêng cho mobile). */}
        {bodyOrder.map((key) => {
          const node = bodyNodes[key];
          return node ? <div key={key}>{node}</div> : null;
        })}

        {/* Nội dung dài SEO (contentBottom) — dưới lưới sản phẩm gợi ý; chỉ render khi admin có nhập.
            Không thuộc panel "Hiển thị trên web" (admin không soạn ở form sản phẩm) → chỉ gate theo nội dung. */}
        {contentBottomHtml ? (
          <section className="mb-10">
            <ProductContentBottom viHtml={contentBottomHtml} />
          </section>
        ) : null}

        {/* Sản phẩm khách đã xem — lưu localStorage; bỏ qua trong preview. */}
        {!previewMode && (
          <RecentlyViewedSection currentProductId={product.id} currentProduct={recentRecord} />
        )}

        {/* Dải liên hệ cửa hàng ở chân trang (local-SEO). Lấy từ system settings. */}
        {!product.discontinued ? (
          <ProductContactCta
            productName={name}
            siteName={siteName}
            address={contactAddress || undefined}
            zaloUrl={zaloUrl || undefined}
          />
        ) : null}
      </div>
    </div>
  );

  return (
    <>
      {previewMode ? (
        inner
      ) : (
        <LocalizedContentProvider kind="product" slug={product.slug}>
          {inner}
        </LocalizedContentProvider>
      )}
    </>
  );
}
