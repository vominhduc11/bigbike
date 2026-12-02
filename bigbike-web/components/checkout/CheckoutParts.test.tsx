import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { CheckoutSummary } from "@/components/checkout/parts/CheckoutSummary";
import { CheckoutConfirmRow, ZaloSupportBlock } from "@/components/checkout/parts/atoms";
import type { Cart } from "@/lib/contracts/commerce";

vi.mock("next-intl", () => ({
  useLocale: () => "vi",
  useTranslations: () => {
    const translate = (key: string) => key;
    translate.rich = (key: string) => key;
    return translate;
  },
}));

const cart = {
  id: "cart-1",
  currency: "VND",
  items: [
    {
      id: "item-1",
      productId: "product-1",
      productName: "Mũ bảo hiểm AGV K1S",
      variantName: "Trắng, size L",
      quantity: 1,
      unitPrice: 6100000,
      lineTotal: 6100000,
      available: true,
    },
  ],
  totals: {
    subtotalAmount: 6100000,
    discountAmount: 0,
    shippingAmount: 30000,
    totalAmount: 6130000,
  },
} as Cart;

describe("CheckoutSummary", () => {
  it("hiển thị sản phẩm, phí vận chuyển và tổng tiền", () => {
    render(
      <CheckoutSummary
        cart={cart}
        cartSubtotal={6100000}
        grandTotal={6130000}
        submitting={false}
        cartLoading={false}
        contactAddress="Địa chỉ từ cài đặt"
      />,
    );
    expect(screen.getByText("Mũ bảo hiểm AGV K1S")).toBeInTheDocument();
    expect(screen.getAllByText("6.100.000 đ").length).toBeGreaterThan(0);
    expect(screen.getByText("30.000 đ")).toBeInTheDocument();
    expect(screen.getByText("6.130.000 đ")).toBeInTheDocument();
    expect(screen.getByText("Địa chỉ từ cài đặt")).toBeInTheDocument();
  });

  it("dùng URL và tên hiển thị Zalo từ cài đặt", () => {
    render(<ZaloSupportBlock zaloUrl="0901234567" zaloDisplay="Zalo BigBike" />);
    expect(screen.getByRole("link", { name: /zaloSupportCta/i })).toHaveAttribute(
      "href",
      "https://zalo.me/0901234567",
    );
    expect(screen.getByText("Zalo BigBike")).toBeInTheDocument();
  });
});

describe("Checkout payment", () => {
  it("keeps the order confirmation checkbox usable for the COD-only checkout", () => {
    const onCheckedChange = vi.fn();
    render(<CheckoutConfirmRow checked={false} onCheckedChange={onCheckedChange} />);
    const checkbox = screen.getByRole("checkbox");
    expect(checkbox).not.toBeChecked();
    fireEvent.click(checkbox);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });
});
