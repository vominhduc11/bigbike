"use client";

import { useState } from "react";
import Link from "@/i18n/StorefrontLink";
import { useLocale, useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { CheckoutBodySkeleton } from "@/components/ui/Skeletons";
import { Textarea } from "@/components/ui/textarea";
import { formatVnd, telHref } from "@/lib/utils/format";
import { toCartPath, toProductListPath } from "@/lib/utils/routes";
import { type Locale } from "@/i18n/locale";
import { listPublicSettings } from "@/lib/api/public-api";
import { queryKeys } from "@/lib/query/keys";
import { requestContactOpen } from "@/lib/contact/contact-launcher";
import type { PublicSiteSetting } from "@/lib/contracts/public";
import { pickSetting } from "@/lib/utils/settings";
import { CheckoutConfirmRow, ZaloSupportBlock } from "./parts/atoms";
import { CheckoutAddressFields } from "./parts/CheckoutAddressFields";
import { CheckoutSummary } from "./parts/CheckoutSummary";
import { useCheckout } from "./parts/useCheckout";
import { claimAnalyticsSessionEvent, trackAddPaymentInfo } from "@/lib/analytics";

const GA_PAYMENT_KEY = "COD";

/**
 * Nội dung trang Thanh toán — được nâng cấp theo Mockup 1 (tiêu chuẩn UI/UX cao cấp).
 * GIỮ NGUYÊN toàn bộ hook useCheckout + logic thật của bigbike-web.
 */
export function CheckoutClient({ settings = [] }: { settings?: PublicSiteSetting[] }) {
  const t = useTranslations("Checkout");
  const tCart = useTranslations("Cart");
  const locale = useLocale() as Locale;
  const [confirmedChecked, setConfirmedChecked] = useState(false);
  const { data: freshSettingsResult } = useQuery({
    queryKey: queryKeys.publicSettingsResult(locale),
    queryFn: () => listPublicSettings(locale),
    initialData: { data: settings, error: null },
    staleTime: 5 * 60 * 1000,
  });
  const activeSettings = freshSettingsResult?.data ?? settings;
  const activeHotline = pickSetting(activeSettings, ["hotline", "phone"]);
  const contactAddress = pickSetting(activeSettings, ["contact_address", "address"]);
  const zaloUrl = pickSetting(activeSettings, ["zalo_url"]);
  const zaloDisplay = pickSetting(activeSettings, ["zalo_display"]);

  const {
    cart,
    recoverable,
    retryPendingCheckout,
    cartLoading,
    cartError,
    submitError,
    priceChanges,
    pendingOrderNav,
    handleSubmit,
    confirmPendingOrder,
    register,
    addressErrors,
    vnAddress,
    onVnChange,
    onVnBlur,
    customerNote,
    setCustomerNote,
    shipToDifferent,
    setShipToDifferent,
    registerShip,
    shipErrors,
    vnShip,
    onVnChangeShip,
    onVnBlurShip,
    cartSubtotal,
    grandTotal,
    submitting,
  } = useCheckout();

  if (pendingOrderNav) {
    return (
      <div className="space-y-4">
        {priceChanges.length > 0 && pendingOrderNav && (
          <div className="border border-info/30 bg-info/10 p-5" role="status">
            <p className="mt-0 font-semibold">{t("priceChanged")}</p>
            <ul className="mb-4 list-disc pl-6">
              {priceChanges.map((pc, i) => (
                <li key={`${pc.productName}-${i}`}>
                  {pc.productName}: {formatVnd(pc.oldPrice, locale)} -{" "}
                  {formatVnd(pc.newPrice, locale)}
                </li>
              ))}
            </ul>
            <Button
              type="button"
              variant="dark"
              className="rounded-none"
              onClick={confirmPendingOrder}
            >
              {t("viewOrderConfirmation")}
            </Button>
          </div>
        )}
      </div>
    );
  }
  if (recoverable || (submitting && !cart?.items.length)) {
    return (
      <div className="space-y-4 border border-border p-6" role="status">
        <p>{submitError || t("recoveringOrder")}</p>
        <Button disabled={submitting} onClick={() => void retryPendingCheckout()}>
          {t("retryOrder")}
        </Button>
        <Button asChild variant="link">
          <Link href={toCartPath(locale)}>{t("backToCart")}</Link>
        </Button>
      </div>
    );
  }

  if (cartLoading && !cart) {
    // Cùng khối ruột mà app/dat-hang/loading.tsx dùng cho lần điều hướng đầu. Chỉ
    // lấy phần ruột: tiêu đề + đường dẫn thật đã render ngay phía trên component
    // này, dùng cả khung sẽ hiện tiêu đề hai lần.
    return <CheckoutBodySkeleton />;
  }

  if (cartError) {
    return (
      <div className="border border-destructive bg-accent p-5 text-destructive" role="alert">
        {t("loadCartFailed")}{" "}
        <Link href={toCartPath(locale)} className="font-semibold text-destructive! underline">
          {t("backToCart")}
        </Link>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="py-10 text-center" role="status">
        <p className="font-body text-a2-page font-semibold">{tCart("emptyHeading")}</p>
        <p className="mb-6 text-muted-foreground">{t("emptyDescription")}</p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Button asChild className="rounded-none">
            <Link href={toProductListPath(locale)}>{t("continueShopping")}</Link>
          </Button>
          <Button asChild variant="link">
            <Link href={toCartPath(locale)}>{t("viewCart")}</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form data-checkout-form data-clarity-mask="true" onSubmit={handleSubmit} noValidate>
      <div className="space-y-4">
        {submitError && (
          <div className="border border-destructive bg-accent p-5 text-destructive" role="alert">
            {submitError}
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(320px,420px)]">
        {/* ===== CỘT TRÁI: FORM ===== */}
        <div className="space-y-4">
          {/* Card 1: Thông tin nhận hàng */}
          <section className="border border-border bg-background p-6">
            <h2 className="mb-6 font-body text-a2-page font-semibold">{t("step1Title")}</h2>

            <div className="space-y-4">
              <CheckoutAddressFields
                idPrefix="billing"
                autoCompletePrefix=""
                register={register}
                errors={addressErrors}
                includeEmail
                vnValue={vnAddress}
                onVnChange={onVnChange}
                onVnBlur={onVnBlur}
              />

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="order_comments"
                  className="font-body text-a5-meta font-bold text-foreground"
                >
                  {t("noteLabel")}{" "}
                  <span className="font-normal text-muted-foreground">{t("noteOptional")}</span>
                </label>
                <Textarea
                  id="order_comments"
                  placeholder={t("notePlaceholder")}
                  value={customerNote}
                  onChange={(e) => setCustomerNote(e.target.value)}
                  maxLength={1000}
                  rows={4}
                />
              </div>
            </div>
          </section>

          {/* Địa chỉ giao hàng khác (nếu cần) */}
          <section className="border border-border bg-background p-6">
            <div>
              <label className="inline-flex! cursor-pointer items-center gap-2 font-bold select-none text-a5-meta">
                <Checkbox
                  checked={shipToDifferent}
                  onCheckedChange={(checked) => setShipToDifferent(checked === true)}
                  className="border-black data-[state=checked]:bg-black data-[state=checked]:text-white rounded-none h-5 w-5"
                />
                {t("shipToDifferent")}
              </label>
            </div>

            {shipToDifferent && (
              <div className="mt-6">
                <h3 className="mb-4 font-body text-a4-content font-semibold">
                  {t("shippingAddressTitle")}
                </h3>
                <div className="space-y-4">
                  <CheckoutAddressFields
                    idPrefix="shipping"
                    autoCompletePrefix="shipping "
                    register={registerShip}
                    errors={shipErrors}
                    includeEmail={false}
                    vnValue={vnShip}
                    onVnChange={onVnChangeShip}
                    onVnBlur={onVnBlurShip}
                  />
                </div>
              </div>
            )}
          </section>

          {/* Card 2: Phương thức thanh toán */}
          <section className="border border-border bg-background p-6">
            <h2 className="mb-6 font-body text-a2-page font-semibold">{t("paymentMethodTitle")}</h2>

            <p className="m-0 border border-brand/30 bg-secondary p-4 text-a4-content leading-relaxed text-foreground">
              {t("codOnlyNotice")}
            </p>

            <CheckoutConfirmRow
              checked={confirmedChecked}
              onCheckedChange={(checked) => {
                setConfirmedChecked(checked);
                if (checked && claimAnalyticsSessionEvent(`payment:${cart.id}:${GA_PAYMENT_KEY}`)) {
                  trackAddPaymentInfo(cart);
                }
              }}
            />

            <Button
              type="submit"
              className="mt-6 h-auto min-h-14 w-full rounded-none px-5 py-4 text-center"
              disabled={submitting || cartLoading || !cart.items.length || !confirmedChecked}
            >
              {submitting ? t("placingOrder") : t("placeOrderCallConfirm")}
            </Button>
            <div className="mt-2 flex justify-center">
              <Button
                type="button"
                variant="link"
                className="min-h-11"
                data-contact-support
                data-analytics-location="checkout"
                aria-haspopup="dialog"
                aria-controls="bigbike-contact-panel"
                disabled={submitting}
                onClick={(event) => requestContactOpen(event.currentTarget)}
              >
                {t("needHelp")}
              </Button>
            </div>
            <p className="mb-0 mt-3 text-center text-a5-meta text-muted-foreground">
              {t("confirmationTiming")}
              {activeHotline ? (
                <>
                  {" "}
                  {t("hotlineLabel")}:{" "}
                  <a
                    className="font-semibold text-foreground hover:text-brand"
                    href={telHref(activeHotline)}
                    data-analytics-location="checkout"
                  >
                    {activeHotline}
                  </a>
                </>
              ) : null}
            </p>
          </section>
        </div>

        {/* ===== CỘT PHẢI: TÓM TẮT ĐƠN HÀNG ===== */}
        <div className="space-y-4 md:sticky md:top-24 md:self-start">
          <CheckoutSummary
            cart={cart}
            cartSubtotal={cartSubtotal}
            grandTotal={grandTotal}
            submitting={submitting}
            cartLoading={cartLoading}
            contactAddress={contactAddress}
          />
          <ZaloSupportBlock zaloUrl={zaloUrl} zaloDisplay={zaloDisplay} />
        </div>
      </div>
    </form>
  );
}
