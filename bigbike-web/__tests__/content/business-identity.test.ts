import { describe, expect, it } from "vitest";

import {
  getAdvisorName,
  getBusinessName,
  getBusinessRegistration,
  getBusinessRepresentative,
} from "../../lib/content/business-identity";

describe("business identity (POLICY_PAGE_RULE_004)", () => {
  it("keeps the registered Vietnamese name and representative on Vietnamese pages", () => {
    expect(getBusinessName("vi")).toBe("HỘ KINH DOANH BIGBIKE.VN - BẢO HỘ MÔ TÔ");
    expect(getBusinessRepresentative("vi")).toBe("Lý Ngọc Minh Thư");
    expect(getAdvisorName("vi")).toBe("Mrs. Thư");
  });

  it("leads with English on English pages and keeps the registered name in brackets", () => {
    expect(getBusinessName("en")).toBe(
      "BIGBIKE.VN - MOTORCYCLE PROTECTIVE GEAR BUSINESS (HỘ KINH DOANH BIGBIKE.VN - BẢO HỘ MÔ TÔ)",
    );
    expect(getBusinessRepresentative("en")).toBe("Ly Ngoc Minh Thu");
    expect(getAdvisorName("en")).toBe("Mrs. Thu");
    expect(getBusinessRegistration("en")).toMatch(/^BIGBIKE\.VN - MOTORCYCLE.+079190004735/);
  });
});
