-- Owner 02/12/2026, POLICY_PAGE_RULE_004: English pages write the shop address and names
-- without diacritics. Replace only these strings; every other edit in these settings stays intact.
UPDATE site_settings
SET setting_value_en = replace(replace(setting_value_en,
        '79/30/52 Âu Cơ, Hòa Bình Ward', '79/30/52 Au Co, Hoa Binh Ward'),
        'Mrs. Thư', 'Mrs. Thu'),
    updated_at = now()
WHERE setting_key IN ('footer_description', 'home_content_bottom_html')
  AND (strpos(setting_value_en, '79/30/52 Âu Cơ, Hòa Bình Ward') > 0
    OR strpos(setting_value_en, 'Mrs. Thư') > 0);
