-- SHIP_RULE_001: bring stored Vietnamese and English product copy in line with checkout.
DO $$
DECLARE
    badge_pattern CONSTANT TEXT := '>([[:space:]]*)free[[:space:]_-]*(nationwide[[:space:]]+)?ship(ping)?([[:space:]]+toàn quốc)?([[:space:]]*[-/][[:space:]]*COD)?[[:space:]]*<';
    copy_edit RECORD;
BEGIN
    UPDATE products
    SET trust_badges_html = regexp_replace(
            trust_badges_html, badge_pattern, '>Phí giao hàng 30.000 ₫/đơn\5<', 'gi'),
        trust_badges_html_en = regexp_replace(
            trust_badges_html_en, badge_pattern, '>Delivery fee VND 30,000 per order\5<', 'gi'),
        updated_at = CURRENT_TIMESTAMP
    WHERE trust_badges_html ~* badge_pattern OR trust_badges_html_en ~* badge_pattern;

    UPDATE products AS p
    SET commitments = (
            SELECT coalesce(jsonb_agg(
                CASE entry->>'title'
                    WHEN 'Freeship/COD' THEN entry || jsonb_build_object(
                        'title', 'Giao toàn quốc, COD', 'titleEn', 'Nationwide delivery, COD')
                    WHEN 'Giao toàn quốc, COD, freeship' THEN entry || jsonb_build_object(
                        'title', 'Giao toàn quốc, COD', 'titleEn', 'Nationwide delivery, COD')
                    WHEN 'Toàn quốc, COD, freeship' THEN entry || jsonb_build_object(
                        'title', 'Giao toàn quốc, COD', 'titleEn', 'Nationwide delivery, COD')
                    ELSE entry
                END ORDER BY position
            ) FILTER (WHERE NOT (
                entry @> '{"icon":"gift","title":"Freeship toàn quốc","titleEn":"Free nationwide shipping","subtitle":null,"subtitleEn":null}'
            )), '[]'::jsonb)
            FROM jsonb_array_elements(p.commitments) WITH ORDINALITY AS item(entry, position)
        ),
        updated_at = CURRENT_TIMESTAMP
    WHERE jsonb_typeof(commitments) = 'array'
      AND commitments::text ~* 'freeship|free nationwide shipping';

    -- Match the verified phrases in the existing prose. Keep localized JSON structure,
    -- headings, and adjacent offers, including the separate shoe-cleaning benefit.
    FOR copy_edit IN
        SELECT * FROM (VALUES
            ('Giao toàn quốc, freeship, cho mặc thử tại shop.', 'Giao toàn quốc, cho mặc thử tại shop.'),
            ('Nationwide delivery, free shipping, try it on at the store.', 'Nationwide delivery, try it on at the store.'),
            (', free ship.', '.'),
            (', free shipping.', '.'),
            (', miễn phí vận chuyển toàn quốc', ''),
            (', with free shipping nationwide', ''),
            (', free shipping nationwide', '')
        ) AS edits(old_copy, new_copy)
    LOOP
        UPDATE products
        SET description = replace(description, copy_edit.old_copy, copy_edit.new_copy),
            description_en = replace(description_en, copy_edit.old_copy, copy_edit.new_copy),
            description_blocks = replace(description_blocks::text, copy_edit.old_copy, copy_edit.new_copy)::jsonb,
            short_description = replace(short_description, copy_edit.old_copy, copy_edit.new_copy),
            short_description_en = replace(short_description_en, copy_edit.old_copy, copy_edit.new_copy),
            specifications_html = replace(specifications_html, copy_edit.old_copy, copy_edit.new_copy),
            specifications_html_en = replace(specifications_html_en, copy_edit.old_copy, copy_edit.new_copy),
            faqs = replace(faqs::text, copy_edit.old_copy, copy_edit.new_copy)::jsonb,
            updated_at = CURRENT_TIMESTAMP
        WHERE strpos(concat_ws(' ', description, description_en, description_blocks,
                              short_description, short_description_en,
                              specifications_html, specifications_html_en, faqs),
                     copy_edit.old_copy) > 0;
    END LOOP;
END $$;
