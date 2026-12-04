import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ProductCard } from "@/components/catalog/ProductCard";
import { PurchaseSection } from "@/components/catalog/PurchaseSection";
import { merchantProduct, merchantVariants } from "../merchant/fixtures";

const state = vi.hoisted(() => ({
  locale: "vi",
  query: {
    data: undefined as unknown,
    isError: false,
    isFetchedAfterMount: false,
    isFetching: false,
  },
}));
vi.mock("@tanstack/react-query", () => ({ useQuery: () => state.query }));
vi.mock("next-intl", () => ({
  useLocale: () => state.locale,
  useTranslations: () => (key: string) => key,
}));
vi.mock("@/lib/cart-context", () => ({ useCart: () => ({ addToCart: vi.fn() }) }));
vi.mock("@/lib/analytics", () => ({
  getAnalyticsVariant: () => undefined,
  toGa4ItemFromProduct: () => ({}),
  trackViewItem: vi.fn(),
}));
vi.mock("@/components/i18n/LocalizedContent", () => ({
  useLocalizedField: () => undefined,
  LHtml: () => null,
}));
vi.mock("@/components/i18n/LocalizedLink", () => ({
  LocalizedLink: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));
vi.mock("@/components/catalog/ProductGallery", () => ({ ProductGallery: () => null }));
vi.mock("@/components/catalog/MobileStickyPurchaseBar", () => ({
  MobileStickyPurchaseBar: () => null,
}));
vi.mock("@/components/catalog/purchase/RatingBlock", () => ({ RatingBlock: () => null }));
vi.mock("@/components/catalog/purchase/CommitmentsList", () => ({ CommitmentsList: () => null }));
vi.mock("@/components/catalog/purchase/BuyButtons", () => ({
  BuyButtons: ({ canBuy }: { canBuy: boolean }) => <button disabled={!canBuy}>Buy</button>,
}));

it("locks fallback purchases until this mount verifies price/stock, and locks again after failure", () => {
  const product = merchantProduct();
  const props = { product, gallery: [], rating: null, ratingCount: null, fallback: true };
  const view = render(<PurchaseSection {...props} />);
  expect(screen.getByRole("button", { name: "Buy" })).toBeDisabled();
  state.query = {
    data: { pricing: product.price, stock: { stockState: "IN_STOCK" }, variants: [] },
    isError: false,
    isFetchedAfterMount: false,
    isFetching: false,
  };
  view.rerender(<PurchaseSection {...props} />);
  expect(screen.getByRole("button", { name: "Buy" })).toBeDisabled();
  state.query.isFetchedAfterMount = true;
  view.rerender(<PurchaseSection {...props} />);
  expect(screen.getByRole("button", { name: "Buy" })).toBeEnabled();
  state.query.isError = true;
  view.rerender(<PurchaseSection {...props} />);
  expect(screen.getByRole("button", { name: "Buy" })).toBeDisabled();
  view.unmount();
});

it.each([
  ["vi", "350.000 – 1.150.000 ₫"],
  ["en", "350,000 – 1,150,000 VND"],
])(
  "renders the common discount and price range in %s without a struck price",
  (locale, expected) => {
    state.locale = locale;
    state.query.data = undefined;
    state.query.isError = false;
    const product = merchantVariants();
    product.price.variantPriceSummary = {
      minPrice: 350000,
      maxPrice: 1150000,
      discountPercent: 50,
      strikeThroughPrice: null,
    };
    const card = render(<ProductCard product={product} />);
    expect(card.getByText(expected)).toBeInTheDocument();
    expect(card.getByText("50%")).toBeInTheDocument();
    expect(card.container.querySelector("[data-product-old-price]")).toBeNull();
    card.unmount();

    const detail = render(
      <PurchaseSection product={product} gallery={[]} rating={null} ratingCount={null} />,
    );
    expect(detail.getByText(expected)).toBeInTheDocument();
    expect(detail.getByText("-50%")).toBeInTheDocument();
    expect(detail.getByRole("button", { name: "Buy" })).toBeDisabled();
    detail.unmount();
  },
);

it("keeps an unpriced linked choice unavailable instead of showing the parent or selling it", () => {
  state.locale = "vi";
  state.query.data = undefined;
  state.query.isError = false;
  const product = merchantVariants();
  product.variants![0].price = null;
  const detail = render(
    <PurchaseSection
      product={product}
      gallery={[]}
      rating={null}
      ratingCount={null}
      initialVariantId="variant-blue"
    />,
  );
  expect(detail.getByText("—")).toBeInTheDocument();
  expect(detail.getByRole("button", { name: "Buy" })).toBeDisabled();
  detail.unmount();
});
