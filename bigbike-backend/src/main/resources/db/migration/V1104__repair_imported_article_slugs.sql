-- ARTICLE_RULE_003: three articles imported from WordPress kept percent-encoded accents in their slug,
-- so the storefront refuses to open them. Give them a clean slug and send every known old link there.
DO $$
DECLARE
    repair RECORD;
    address RECORD;
    english_slug TEXT;
    old_slugs TEXT[];
BEGIN
    FOR repair IN
        SELECT * FROM (VALUES
            ('tieu-die%cc%89m-mu%cc%83-ba%cc%89o-hie%cc%89m-agv-chinh-ha%cc%83ng',
             'tieu-diem-mu-bao-hiem-agv-chinh-hang'),
            ('quan-giap-alpinestar-giup-duo%cc%a3c-gi-cho-ba%cc%a3n',
             'quan-giap-alpinestar-giup-duoc-gi-cho-ban'),
            ('danh-gia-non-ba%cc%89o-hie%cc%89m-full-face-hjc-tr1',
             'danh-gia-non-bao-hiem-full-face-hjc-tr1')
        ) AS imported(old_slug, new_slug)
    LOOP
        UPDATE articles AS article
        SET slug = repair.new_slug,
            updated_at = CURRENT_TIMESTAMP
        WHERE article.slug = repair.old_slug
          AND NOT EXISTS (
              SELECT 1 FROM articles AS other
              WHERE other.id <> article.id
                AND repair.new_slug IN (other.slug, other.slug_en)
          )
        RETURNING NULLIF(BTRIM(article.slug_en), '') INTO english_slug;
        CONTINUE WHEN NOT FOUND;

        -- The WordPress link, the same link as browsers encode it, the link the storefront published,
        -- and the .html links still used inside other articles.
        old_slugs := ARRAY[
            repair.old_slug,
            REPLACE(REPLACE(repair.old_slug, '%cc', '%CC'), '%a3', '%A3'),
            REPLACE(repair.old_slug, '%', '%25')
        ];
        old_slugs := old_slugs
            || ARRAY[old_slugs[1] || '.html', old_slugs[2] || '.html', repair.new_slug || '.html'];

        -- The article opens at these addresses now, so no rule may lead away from them.
        DELETE FROM redirects
        WHERE source_pattern IN ('/tin-tuc/' || repair.new_slug, '/en/tin-tuc/' || repair.new_slug);

        -- REDIRECT_RULE_016: an article with its own English slug needs English sources to stay at one hop.
        FOR address IN
            SELECT * FROM (VALUES
                ('/tin-tuc/', '/tin-tuc/' || repair.new_slug),
                ('/en/tin-tuc/', '/en/tin-tuc/' || english_slug)
            ) AS localized(prefix, target)
            WHERE target IS NOT NULL
        LOOP
            UPDATE redirects
            SET target_url = address.target,
                updated_at = CURRENT_TIMESTAMP
            WHERE RTRIM(REGEXP_REPLACE(target_url, '^https?://bigbike\.vn', ''), '/') IN (
                SELECT address.prefix || old_slug FROM UNNEST(old_slugs) AS old_slug
            );

            INSERT INTO redirects
                (id, source_pattern, target_url, enabled, hit_count, created_at, updated_at, status_code)
            SELECT gen_random_uuid(), address.prefix || old_slug, address.target, TRUE, 0,
                   CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 301
            FROM UNNEST(old_slugs) AS old_slug
            ON CONFLICT (source_pattern) DO UPDATE
            SET target_url = EXCLUDED.target_url,
                enabled = TRUE,
                status_code = 301,
                updated_at = EXCLUDED.updated_at;
        END LOOP;
    END LOOP;
END $$;
