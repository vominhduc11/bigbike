import { getImageProps } from "next/image";
import type { HeroSlide } from "@/components/home/HeroSlider";
import type { Locale } from "@/i18n/locale";
import type { HomeSlider } from "@/lib/contracts/public";
import { resolveMediaUrl, toLegacyWpMediaUrl, toSafePublicHref } from "@/lib/utils/format";

export function toHeroSlide(slider: HomeSlider, locale: Locale = "vi"): HeroSlide | null {
  if (locale === "en") {
    const image = slider.localizedProductImage;
    const src = resolveMediaUrl(image?.url);
    const title = slider.productName?.trim();
    const href = toSafePublicHref(slider.productPath, "");
    if (!src || !title || !href) return null;
    const desktop = responsiveBanner(src, image?.width ?? 1200, image?.height ?? 1200, "50vw");
    const mobile = responsiveBanner(src, image?.width ?? 1200, image?.height ?? 1200);
    return {
      id: slider.id,
      desktopSrc: desktop.src,
      desktopSrcSet: desktop.srcSet,
      mobileSrc: mobile.src,
      mobileSrcSet: mobile.srcSet,
      desktopSizes: "50vw",
      alt: title,
      href,
      productName: title,
      categoryName: "",
      productCode: slider.sku?.trim() || "",
      showProductCopy: true,
    };
  }
  const desktopSrc = toLegacyWpMediaUrl(resolveMediaUrl(slider.desktopImage?.url?.trim()));
  if (!desktopSrc) return null;

  const mobileSrc = toLegacyWpMediaUrl(resolveMediaUrl(slider.mobileImage?.url?.trim()));
  const desktop = responsiveBanner(
    desktopSrc,
    slider.desktopImage?.width,
    slider.desktopImage?.height,
  );
  const mobile = mobileSrc
    ? responsiveBanner(mobileSrc, slider.mobileImage?.width, slider.mobileImage?.height)
    : null;
  const productName = slider.productName?.trim() ?? "";
  const categoryName = slider.categoryName?.trim() ?? "";

  return {
    id: slider.id,
    desktopSrc: desktop.src,
    desktopSrcSet: desktop.srcSet,
    mobileSrc: mobile?.src ?? null,
    mobileSrcSet: mobile?.srcSet,
    alt: productName || categoryName || slider.desktopImage?.alt?.trim() || "BigBike",
    href: toSafePublicHref(slider.productPath ?? slider.productLink, "") || null,
    productName,
    categoryName,
    productCode: slider.sku?.trim() || "BIGBIKE",
  };
}

function responsiveBanner(
  src: string,
  width?: number | null,
  height?: number | null,
  sizes = "100vw",
) {
  if (!src.startsWith("/media/") || !width || !height) return { src, srcSet: undefined };
  return getImageProps({ src, width, height, sizes, alt: "" }).props;
}
