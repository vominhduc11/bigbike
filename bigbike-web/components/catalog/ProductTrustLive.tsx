"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import type { Product, ProductSnapshot, ProductStockState } from "@/lib/contracts/public";
import { deriveDisplayPricing, formatDisplayPrice } from "@/lib/pricing";
import { queryKeys } from "@/lib/query/keys";
import { Tr } from "@/components/i18n/Tr";

// Giá + tồn kho cho khối "Mua tại BigBike.vn" (#12). Trước đây khối này đọc giá/tồn TĨNH
// lúc dựng trang nên LỆCH với khu mua hàng chính (PurchaseSection): không tính giảm giá,
// không tính trạng thái "tắt bán thủ công" → có thể hiện "Còn hàng"/giá gốc trong khi nút
// mua đã "Hết hàng"/giá khuyến mãi. Ở đây dùng CHUNG nguồn thời gian thực: cùng
// queryKeys.productSnapshot(slug, locale) nên react-query chia sẻ cache, KHÔNG fetch thừa.

function useSnapshot(product: Product, previewMode: boolean): ProductSnapshot | undefined {
  const locale = useLocale();
  const { data } = useQuery<ProductSnapshot>({
    queryKey: queryKeys.productSnapshot(product.slug, locale),
    queryFn: async () => {
      const res = await fetch(`/api/products/${product.slug}/snapshot/?lang=${locale}`);
      if (!res.ok) throw new Error("snapshot");
      return res.json() as Promise<ProductSnapshot>;
    },
    staleTime: 30 * 1000,
    refetchOnWindowFocus: true,
    retry: 2,
    // Xem trước (admin) render bản nháp qua postMessage, slug có thể chưa tồn tại → không poll.
    enabled: !previewMode,
  });
  return data;
}

/** Giá hiển thị = giá hiệu lực (đã tính giảm giá), khớp con số lớn ở nút mua. */
export function TrustLivePrice({
  product,
  previewMode = false,
  choiceId,
}: {
  product: Product;
  previewMode?: boolean;
  choiceId?: string | null;
}) {
  const locale = useLocale();
  const snap = useSnapshot(product, previewMode);
  const chosen = (snap?.variants ?? product.variants)?.find((choice) => choice.id === choiceId);
  const pricing = chosen
    ? deriveDisplayPricing(chosen.price, "choice")
    : deriveDisplayPricing(snap?.pricing ?? product.price);
  return <>{formatDisplayPrice(pricing, locale)}</>;
}

/**
 * Tồn kho hiển thị — mirror STOCK_RULE_009: mô hình boolean Còn/Hết, KHÔNG hiển
 * thị số lượng và KHÔNG còn tầng "Sắp hết". Trạng thái lấy từ stockState tổng.
 */
export function TrustLiveStock({
  product,
  previewMode = false,
  choiceId,
}: {
  product: Product;
  previewMode?: boolean;
  choiceId?: string | null;
}) {
  const snap = useSnapshot(product, previewMode);

  const chosen = (snap?.variants ?? product.variants)?.find((choice) => choice.id === choiceId);
  const state =
    chosen?.stockState ??
    (snap?.stock.stockState as ProductStockState | undefined) ??
    product.stockState;

  const isOut = state === "OUT_OF_STOCK";
  const key: ProductStockState = isOut ? "OUT_OF_STOCK" : "IN_STOCK";
  // "Còn hàng" xanh success (ngoại lệ chức năng — xem STYLEGUIDE.md State colors); "Hết hàng"
  // giữ màu chữ mặc định, không dùng đỏ brand để tránh giành sự chú ý với giá/CTA.
  return (
    <span className={isOut ? undefined : "text-success"}>
      <Tr ns="Product" k={`stockState.${key}`} />
    </span>
  );
}
