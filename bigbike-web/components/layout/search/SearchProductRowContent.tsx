import { useLocale } from "next-intl";
import { MediaImage } from "@/components/ui/MediaImage";
import type { ProductPrice } from "@/lib/contracts/public";
import { deriveDisplayPricing, formatDisplayPrice } from "@/lib/pricing";
import { resolveMediaUrl } from "@/lib/utils/format";

type SearchProductRowContentProps = {
  name: string;
  price?: Partial<ProductPrice> | null;
  image?: { url?: string; alt?: string; width?: number | null; height?: number | null } | null;
};

/** Shared product presentation for both empty-query shortcuts and live results. */
export function SearchProductRowContent({ name, price, image }: SearchProductRowContentProps) {
  const locale = useLocale();
  const imageUrl = resolveMediaUrl(image?.url);

  return (
    <>
      {imageUrl ? (
        <MediaImage
          image={{ ...image, url: imageUrl }}
          altFallback={name}
          width={48}
          height={48}
          sizes="48px"
          className="h-12 w-12 shrink-0 object-contain"
        />
      ) : (
        <div className="h-12 w-12 shrink-0 border border-border bg-secondary" aria-hidden />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate text-a5-meta font-medium text-foreground">{name}</span>
        <span className="text-a5-meta font-bold text-brand-on-dark">
          {formatDisplayPrice(deriveDisplayPricing(price), locale)}
        </span>
      </div>
    </>
  );
}
