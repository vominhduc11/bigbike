import Link from "@/i18n/StorefrontLink";
import type { Locale } from "@/i18n/locale";
import { getPolicyLinks, getRetainedPolicyLinks } from "@/lib/content/policy-pages";
import { getGuideLayout } from "@/lib/content/static-pages";
import { translatePath } from "@/lib/utils/routes";

/** Liên kết chính sách và hướng dẫn size, dựng ở máy chủ theo ngôn ngữ của đường dẫn.
 * Giữ ngoài client bundle: nguồn tên trang nằm chung tệp với toàn bộ nội dung chính sách.
 * Không còn gọi API/Menu admin. */
function buildRetainedMenuItems(locale: Locale) {
  const isEn = locale === "en";

  const guideLayout = getGuideLayout(locale);
  const sizeMuEntry = guideLayout.entries.find((e) => e.pageSlug === "cach-do-size-dau");
  const sizeTrangPhucEntry = guideLayout.entries.find(
    (e) => e.pageSlug === "cach-do-size-trang-phuc",
  );

  return [
    ...getRetainedPolicyLinks(locale),
    {
      id: "helmet-sizing",
      href: "/huong-dan/size-mu/",
      label:
        sizeMuEntry?.title || (isEn ? "Helmet Sizing Guide" : "Cách xác định size mũ bảo hiểm"),
    },
    {
      id: "clothing-sizing",
      href: "/huong-dan/size-trang-phuc/",
      label:
        sizeTrangPhucEntry?.title ||
        (isEn ? "Clothing Sizing Guide" : "Cách đo size trang phục bảo hộ"),
    },
  ];
}

function renderLink(item: { href: string; label: string }, locale: Locale) {
  return (
    <Link
      href={translatePath(item.href, locale)}
      className="flex min-h-11 items-center py-2 text-[var(--bb-text-inverse-secondary)]! no-underline! hover:text-white! focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
    >
      {item.label}
    </Link>
  );
}

export function FooterMenuLinks({
  locale,
  sitemapLabel,
}: {
  locale: Locale;
  sitemapLabel: string;
}) {
  const policies = getPolicyLinks(locale);

  return (
    <ul data-footer-policy-list className="m-0 flex list-none flex-col gap-1 p-0">
      {policies.map((item) => (
        <li key={item.href} data-footer-menu-link={item.id}>
          {renderLink(item, locale)}
        </li>
      ))}
      <li>{renderLink({ href: "/so-do-trang-web/", label: sitemapLabel }, locale)}</li>
    </ul>
  );
}

export function FooterSupportLinks({ locale }: { locale: Locale }) {
  const items = buildRetainedMenuItems(locale);

  return (
    <ul data-footer-retained-links className="m-0 flex list-none flex-col gap-1 p-0">
      {items.map((item) => (
        <li key={item.href} data-footer-support-link={item.id}>
          {renderLink(item, locale)}
        </li>
      ))}
    </ul>
  );
}
