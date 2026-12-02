import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import en from "../../messages/en.json";
import vi from "../../messages/vi.json";
import staticPages from "../../lib/content/static-pages.json";
import { getPolicyLinks } from "../../lib/content/policy-pages";

const repoRoot = process.cwd();

function collectFiles(directory: string, extensions: Set<string>): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) return collectFiles(absolute, extensions);
    return extensions.has(path.extname(entry.name)) ? [absolute] : [];
  });
}

function readPublicCopy(): string {
  // Nội dung trang tĩnh đã đóng băng vào lib/content/static-pages.json (liệt kê
  // rõ bên dưới); thư mục content/pages (.mdx) bản cũ không còn tồn tại.
  const roots = ["messages"];
  const files = roots.flatMap((root) =>
    collectFiles(path.join(repoRoot, root), new Set([".json", ".ts", ".tsx"])),
  );
  const explicitFiles = [
    "components/contact/ContactPageContent.tsx",
    "lib/content/static-pages.json",
  ].map((file) => path.join(repoRoot, file));
  return [...files, ...explicitFiles].map((file) => fs.readFileSync(file, "utf8")).join("\n");
}

describe("public copy audit", () => {
  it("keeps the current contact baseline and removes stale contact details", () => {
    expect(vi.Footer.address).toBe(
      "79/30/52 Âu Cơ, Phường Hòa Bình, Thành phố Hồ Chí Minh, Việt Nam",
    );
    expect(en.Footer.address).toBe("79/30/52 Au Co, Hoa Binh Ward, Ho Chi Minh City, Vietnam");
    expect(vi.StaticPage.advisorThu).toContain("0764.640.679");
    expect(en.StaticPage.advisorThu).toContain("0764.640.679");

    const copy = readPublicCopy();
    expect(copy).not.toMatch(/028\.62797251|0784[. ]640[. ]679|Ward 14|P\.14|Q\.11|Phường 14/);
  });

  it("keeps policy titles and SEO metadata localized", () => {
    for (const slug of ["chinh-sach-bao-hanh", "chinh-sach-bao-mat-thong-tin"]) {
      const page = staticPages[slug as keyof typeof staticPages];
      expect(page.titleEn).toBeTruthy();
      expect(page.seoTitle).toBeTruthy();
      expect(page.seoTitleEn).toBeTruthy();
      expect(page.seoDescription).toBeTruthy();
      expect(page.seoDescriptionEn).toBeTruthy();
    }
    const returnPage = staticPages["chinh-sach-doi-tra-hang"];
    expect(returnPage.titleEn).toBeTruthy();
    expect(returnPage.seoTitleEn).toBeTruthy();
    expect(returnPage.seoDescriptionEn).toBeTruthy();
  });

  it("keeps the retained warranty body in its shared backend source", () => {
    const page = staticPages["chinh-sach-bao-hanh"];
    expect(page.body).toBe("");
    expect(page.bodyEn ?? "").toBe("");
  });

  it("publishes the seven SEO policies with the approved flat shipping update", () => {
    const publication = fs.readFileSync(
      path.join(repoRoot, "../docs/business/POLICY_PUBLICATION_2026-10-02.md"),
      "utf8",
    );
    const sections = Array.from(
      publication
        .replace(/\r\n/g, "\n")
        .matchAll(/## ([^\n]+)\n\nSlug: `([^`]+)`\n\n```text\n([\s\S]*?)\n```/g),
    );
    expect(sections).toHaveLength(7);
    expect(getPolicyLinks("vi").map(({ label }) => label)).toEqual(
      sections.map((section) => section[1]),
    );
    const normalize = (text: string) => text.replace(/\s+/g, " ").trim();
    for (const [, title, slug, copy] of sections) {
      const page = staticPages[slug as keyof typeof staticPages];
      const rendered = document.createElement("div");
      // Separate HTML elements before decoding entities to retain table/paragraph boundaries.
      rendered.innerHTML = page.body.replace(/<[^>]+>/g, " ");
      let expected = copy.replace(/^\* /gm, "");
      if (slug === "chinh-sach-gia") {
        expected = expected
          .replace(
            /Phí này sẽ được tính toán[^\n]+/,
            "Phí vận chuyển cố định 30.000 đồng mỗi đơn đặt trên website và được hiển thị tại bước đặt hàng.",
          )
          .replace(
            /Ngoài VAT và phí vận chuyển[^\n]+\nNếu có chi phí đặc biệt[^\n]+/,
            "Website không thu thêm phí đóng gói hoặc phí xử lý đơn hàng.",
          );
        expect(page.bodyEn).toContain("VND 30,000 per order");
      }
      if (slug === "chinh-sach-doi-tra-hang") {
        expected = expected.replace(
          /Riêng khách tỉnh có nhu cầu mua số lượng lớn[^\n]+/,
          "Đơn đặt trên website có phí vận chuyển cố định 30.000 đồng mỗi đơn. Phí được hiển thị trước khi khách xác nhận đặt hàng.\n" +
            "Với đơn số lượng lớn hoặc bán sỉ thu xếp ngoài website, phí giao hàng theo mức của đơn vị vận chuyển hoặc theo thỏa thuận. BigBike thông báo mức phí trước khi khách xác nhận.",
        );
        expect(page.bodyEn).toContain("VND 30,000 per order");
      }
      expect(normalize(rendered.textContent ?? ""), title).toBe(normalize(expected));
      expect(page.titleEn, title).toBeTruthy();
      expect(page.bodyEn?.length, title).toBeGreaterThan(300);
    }
  });

  it("rejects the audited mixed-language and Vietnamese copy regressions", () => {
    const copy = readPublicCopy();
    expect(copy).not.toMatch(
      /Followers Facebook|Khách recommend|review 5 sao|Google map|kỉ niệm|Hoá đơn|Huỷ|tuỳ chọn|TP HCM/,
    );
    expect(copy).not.toMatch(/[ÃÆ�]|(?:Ă|ă)[^\p{L}\s]|á(?:º|»|¼|½|¾|¿)|â(?:€|™|œ|ž|”|“|–|—|…)/u);
  });
});
