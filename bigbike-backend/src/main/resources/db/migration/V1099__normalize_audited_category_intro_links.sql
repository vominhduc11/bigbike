-- SEO_RULE_015 / CATEGORY_RULE_008: replace only verified hrefs in existing English introductions.
DO $$
DECLARE
    link RECORD;
    old_attribute TEXT;
    new_attribute TEXT;
BEGIN
    FOR link IN
        SELECT * FROM (VALUES
            ('ao-quan-bao-ho', '/danh-muc/', 'ao-quan-moto-adventure', 'adventure-riding-gear'),
            ('ao-quan-bao-ho', '/danh-muc/', 'ao-quan-moto-mua-he', 'summer-riding-gear'),
            ('ao-quan-bao-ho', '/danh-muc/', 'ao-quan-moto-touring', 'touring-riding-gear'),
            ('balo-tui-deo-tui-treo-xe', '/en/categories/', 'tui-deo-hong-tui-deo-dui', 'waist-and-leg-bags'),
            ('mu-bao-hiem', '/en/categories/', 'mu-bao-hiem-3-4', 'open-face-helmets'),
            ('mu-bao-hiem', '/en/categories/', 'mu-bao-hiem-fullface', 'full-face-helmets'),
            ('mu-bao-hiem', '/en/categories/', 'mu-bao-hiem-lat-ham-thao-ham', 'modular-helmets')
        ) AS audited(source_slug, old_prefix, target_slug, target_slug_en)
    LOOP
        old_attribute := 'href="' || link.old_prefix || link.target_slug || '/"';
        new_attribute := 'href="/en/categories/' || link.target_slug_en || '/"';

        UPDATE categories AS source
        SET intro_content_en = REPLACE(source.intro_content_en, old_attribute, new_attribute),
            updated_at = CURRENT_TIMESTAMP
        WHERE source.slug = link.source_slug
          AND source.is_visible
          AND STRPOS(source.intro_content_en, old_attribute) > 0
          AND EXISTS (
              SELECT 1 FROM categories AS target
              WHERE target.slug = link.target_slug
                AND target.slug_en = link.target_slug_en
                AND target.is_visible
          );
    END LOOP;
END $$;
