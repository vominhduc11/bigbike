/** Thông tin pháp nhân theo tài liệu của chủ shop ngày 01/10/2026 (POLICY_PAGE_RULE_004). */
const BUSINESS_IDENTITY = {
  name: "HỘ KINH DOANH BIGBIKE.VN - BẢO HỘ MÔ TÔ",
  nameEn: "BIGBIKE.VN - MOTORCYCLE PROTECTIVE GEAR BUSINESS",
  representative: "Lý Ngọc Minh Thư",
  representativeEn: "Ly Ngoc Minh Thu",
  registrationNumber: "079190004735",
} as const;

/** EN ghi tên tiếng Anh kèm tên đăng ký gốc trong ngoặc. */
export function getBusinessName(locale: string): string {
  return locale === "en"
    ? `${BUSINESS_IDENTITY.nameEn} (${BUSINESS_IDENTITY.name})`
    : BUSINESS_IDENTITY.name;
}

export function getBusinessRepresentative(locale: string): string {
  return locale === "en" ? BUSINESS_IDENTITY.representativeEn : BUSINESS_IDENTITY.representative;
}

/** Tên người tư vấn Zalo hiển thị cho khách, EN không dấu. */
export function getAdvisorName(locale: string): string {
  return locale === "en" ? "Mrs. Thu" : "Mrs. Thư";
}

export function getBusinessLicense(locale: string): string {
  const details =
    locale === "en"
      ? "issued on 28 November 2025 by the People's Committee of Hoa Binh Ward"
      : "cấp ngày 28 tháng 11 năm 2025 tại UBND phường Hoà Bình";
  const label = locale === "en" ? "Business Registration No." : "GPKD số";
  return `${label} ${BUSINESS_IDENTITY.registrationNumber} ${details}.`;
}

export function getBusinessRegistration(locale: string): string {
  return `${getBusinessName(locale)} — ${getBusinessLicense(locale)}`;
}
