"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "@/i18n/StorefrontLink";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { localizeStorefrontHref, toProductListPath } from "@/lib/utils/routes";
import type { Locale } from "@/i18n/locale";

// Keep the first banner in the server-rendered track while the carousel moves.
const LINK_CLASS = "bb-main-banner-link relative block w-full h-full text-inherit no-underline";
const ARROW_BASE =
  "absolute top-1/2 z-10 inline-flex items-center justify-center p-0 [transform:translateY(-50%)] border-none bg-transparent text-white hover:bg-transparent hover:text-white [&_svg]:!size-auto cursor-pointer [filter:drop-shadow(0_1px_3px_rgba(0,0,0,0.6))] [transition:opacity_0.15s_ease] opacity-100 hover:opacity-75 focus-visible:[outline:2px_solid_rgba(255,255,255,0.7)] focus-visible:[outline-offset:2px] w-12 h-18";
const ARROW_ICON = "block shrink-0 w-22 h-22 max-md:w-15 max-md:h-15";

export type HeroSlide = {
  id: string;
  desktopSrc: string;
  mobileSrc: string | null;
  desktopSrcSet?: string;
  mobileSrcSet?: string;
  desktopSizes?: string;
  showProductCopy?: boolean;
  alt: string;
  /** Link tới trang chi tiết sản phẩm liên kết; null nếu dữ liệu lịch sử chưa có sản phẩm. */
  href: string | null;
  productName: string;
  categoryName: string;
  productCode: string;
};

type HeroSliderProps = {
  slides: HeroSlide[];
};

function HeroSlideView({ slide, priority = false }: { slide: HeroSlide; priority?: boolean }) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Home");
  const href = slide.href ? localizeStorefrontHref(slide.href, locale) : toProductListPath(locale);
  const slideLabel = [
    slide.productName || slide.categoryName || slide.alt || "BigBike",
    slide.productCode,
  ]
    .filter(Boolean)
    .join(" - ");

  const picture = (
    <picture
      className={
        slide.showProductCopy
          ? "block h-3/5 w-full bg-white md:h-full md:w-1/2"
          : "block h-full w-full"
      }
    >
      {slide.mobileSrc ? (
        <source
          media="(max-width: 767px)"
          sizes={slide.mobileSrcSet ? "100vw" : undefined}
          srcSet={slide.mobileSrcSet ?? slide.mobileSrc}
        />
      ) : null}
      <img
        src={slide.desktopSrc}
        srcSet={slide.desktopSrcSet}
        sizes={slide.desktopSrcSet ? (slide.desktopSizes ?? "100vw") : undefined}
        fetchPriority={priority ? "high" : undefined}
        alt={slide.alt}
        className={
          slide.showProductCopy
            ? "bb-main-banner-img block h-full w-full object-contain"
            : "bb-main-banner-img block h-full min-h-[min(40vw,var(--bb-home-hero-height-max))] w-full object-cover object-center max-md:min-h-0"
        }
        loading={priority ? "eager" : "lazy"}
        draggable={false}
      />
    </picture>
  );

  const copy = slide.showProductCopy ? (
    <div className="bb-main-banner-copy flex h-2/5 flex-col justify-center gap-3 bg-black px-12 text-white md:h-full md:w-1/2 md:px-16">
      <h2 className="text-a1-title font-bold uppercase">{slide.productName}</h2>
      <span className="text-b4-action font-semibold uppercase">{t("buyNow")}</span>
    </div>
  ) : null;

  if (!href) {
    return (
      <div className={LINK_CLASS} aria-label={slideLabel}>
        {picture}
        {copy}
      </div>
    );
  }

  return (
    <Link
      href={href}
      prefetch={false}
      draggable={false}
      className={slide.showProductCopy ? LINK_CLASS + " md:flex" : LINK_CLASS}
      aria-label={slideLabel}
      data-analytics-promotion-id={`hero-${slide.id}`}
      data-analytics-promotion-name={slide.productName || slide.categoryName || slide.alt}
      data-analytics-location="homepage_hero"
    >
      {picture}
      {copy}
    </Link>
  );
}

export function HeroSlider({ slides }: HeroSliderProps) {
  const tA = useTranslations("A11y");
  const [activeIndex, setActiveIndex] = useState(0);
  const viewportRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ startX: number; moved: boolean } | null>(null);
  const count = slides.length;

  const move = useCallback(
    (direction: number) => {
      const viewport = viewportRef.current;
      if (!viewport?.clientWidth) return;
      const current = Math.round(viewport.scrollLeft / viewport.clientWidth);
      const next = (current + direction + count) % count;
      viewport.scrollTo({
        left: next * viewport.clientWidth,
        behavior: Math.abs(next - current) > 1 ? "instant" : "auto",
      });
    },
    [count],
  );

  useEffect(() => {
    if (count < 2) return;
    const timer = window.setInterval(() => move(1), 3000);
    return () => window.clearInterval(timer);
  }, [activeIndex, count, move]);

  if (count === 0) return null;

  return (
    <div
      data-bb-full-bleed
      className="bb-main-banner relative aspect-[12/5] h-auto w-full overflow-hidden bg-black max-md:aspect-[411/548]"
      aria-roledescription="carousel"
      aria-label="BigBike"
    >
      <div
        ref={viewportRef}
        className="js-home-banner flex h-full w-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] motion-safe:scroll-smooth"
        onScroll={(event) => {
          const { scrollLeft, clientWidth } = event.currentTarget;
          if (clientWidth) setActiveIndex(Math.round(scrollLeft / clientWidth));
        }}
        onPointerDown={(event) => {
          drag.current =
            event.pointerType === "mouse" && event.button === 0
              ? { startX: event.clientX, moved: false }
              : null;
        }}
        onPointerUp={(event) => {
          if (!drag.current) return;
          const distance = event.clientX - drag.current.startX;
          if (Math.abs(distance) < 40) return;
          drag.current.moved = true;
          move(distance < 0 ? 1 : -1);
        }}
        onClickCapture={(event) => {
          if (event.detail > 0 && drag.current?.moved) event.preventDefault();
          drag.current = null;
        }}
      >
        {slides.map((slide, index) => (
          <div
            key={slide.id}
            className="relative h-full w-full shrink-0 snap-start"
            inert={index !== activeIndex}
            data-product-code={slide.productCode || slide.categoryName || "BIGBIKE"}
          >
            <HeroSlideView slide={slide} priority={index === 0} />
          </div>
        ))}
      </div>

      {count > 1 && (
        <>
          <Button
            type="button"
            variant="ghost"
            className={`${ARROW_BASE} left-2.5`}
            onClick={() => move(-1)}
            aria-label={tA("slidePrev")}
          >
            <ChevronLeft aria-hidden="true" className={ARROW_ICON} strokeWidth={2} />
          </Button>
          <Button
            type="button"
            variant="ghost"
            className={`${ARROW_BASE} right-2.5`}
            onClick={() => move(1)}
            aria-label={tA("slideNext")}
          >
            <ChevronRight aria-hidden="true" className={ARROW_ICON} strokeWidth={2} />
          </Button>
          <div className="absolute left-1/2 bottom-17.5 z-10 flex items-end gap-0 w-[min(370px,calc(100%-48px))] [transform:translateX(-50%)] pb-2.5 border-b border-b-muted-foreground text-white font-body text-a4-content leading-title text-left max-md:hidden">
            <span>
              {activeIndex + 1}/{count}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
