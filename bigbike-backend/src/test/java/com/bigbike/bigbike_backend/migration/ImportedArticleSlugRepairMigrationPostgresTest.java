package com.bigbike.bigbike_backend.migration;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.Map;
import java.util.Objects;
import java.util.TreeMap;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/** ARTICLE_RULE_003: the three imported articles open again and every known old link reaches them in one hop. */
@Testcontainers(disabledWithoutDocker = true)
class ImportedArticleSlugRepairMigrationPostgresTest {

    private static final String AGV = "tieu-diem-mu-bao-hiem-agv-chinh-hang";
    private static final String ALPINESTARS = "quan-giap-alpinestar-giup-duoc-gi-cho-ban";
    private static final String HJC = "danh-gia-non-bao-hiem-full-face-hjc-tr1";

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    private Connection connection;
    private Statement statement;

    @BeforeEach
    void seed() throws SQLException {
        connection = DriverManager.getConnection(
                postgres.getJdbcUrl(), postgres.getUsername(), postgres.getPassword());
        statement = connection.createStatement();
        statement.execute("""
                drop table if exists articles, redirects;
                create table articles (
                    id text primary key, slug text not null unique, slug_en text unique,
                    body text, publish_status text, published_at timestamptz,
                    updated_at timestamptz not null default '2026-01-01');
                create table redirects (
                    id uuid primary key, source_pattern text not null unique, target_url text not null,
                    enabled boolean not null default true, hit_count bigint not null default 0,
                    created_at timestamptz not null default '2026-01-01',
                    updated_at timestamptz not null default '2026-01-01',
                    status_code integer not null default 301);
                insert into articles (id, slug, slug_en, body, publish_status, published_at) values
                    ('agv', 'tieu-die%cc%89m-mu%cc%83-ba%cc%89o-hie%cc%89m-agv-chinh-ha%cc%83ng',
                     'genuine-agv-motorcycle-helmets', 'Bài AGV', 'PUBLISHED', '2020-06-01'),
                    ('alpinestars', 'quan-giap-alpinestar-giup-duo%cc%a3c-gi-cho-ba%cc%a3n',
                     null, 'Bài Alpinestars', 'PUBLISHED', '2020-07-01'),
                    ('hjc', 'danh-gia-non-ba%cc%89o-hie%cc%89m-full-face-hjc-tr1',
                     null, 'Bài HJC', 'DRAFT', '2020-08-01'),
                    ('other', 'bai-khac', null, 'Bài khác', 'PUBLISHED', '2020-09-01');
                """);
    }

    @AfterEach
    void close() throws SQLException {
        connection.close();
    }

    @Test
    void everyKnownOldLinkReachesTheRepairedArticleInOneHop() throws Exception {
        statement.execute("""
                insert into redirects (id, source_pattern, target_url, enabled, hit_count, status_code) values
                    (gen_random_uuid(), '/tin-tuc/%s.html', '/tin-tuc/', true, 7, 301),
                    (gen_random_uuid(), '/tin-tuc/%s.html', '/tin-tuc/', false, 0, 410),
                    (gen_random_uuid(), '/tin-tuc/%s', '/tin-tuc/', true, 0, 301),
                    (gen_random_uuid(), '/link-ngan-agv',
                     'https://bigbike.vn/tin-tuc/tieu-die%%25cc%%2589m-mu%%25cc%%2583-ba%%25cc%%2589o-hie%%25cc%%2589m-agv-chinh-ha%%25cc%%2583ng/',
                     true, 0, 301),
                    (gen_random_uuid(), '/khong-lien-quan', '/tin-tuc/bai-khac', true, 0, 301);
                """.formatted(AGV, ALPINESTARS, HJC));

        migrate();

        assertThat(slugs()).containsExactlyInAnyOrderEntriesOf(Map.of(
                "agv", AGV, "alpinestars", ALPINESTARS, "hjc", HJC, "other", "bai-khac"));
        Map<String, String> redirects = redirects();
        assertThat(redirects)
                .containsEntry("/tin-tuc/tieu-die%cc%89m-mu%cc%83-ba%cc%89o-hie%cc%89m-agv-chinh-ha%cc%83ng",
                        "/tin-tuc/" + AGV)
                .containsEntry("/tin-tuc/tieu-die%CC%89m-mu%CC%83-ba%CC%89o-hie%CC%89m-agv-chinh-ha%CC%83ng",
                        "/tin-tuc/" + AGV)
                .containsEntry("/tin-tuc/tieu-die%25cc%2589m-mu%25cc%2583-ba%25cc%2589o-hie%25cc%2589m"
                        + "-agv-chinh-ha%25cc%2583ng", "/tin-tuc/" + AGV)
                .containsEntry("/tin-tuc/" + AGV + ".html", "/tin-tuc/" + AGV)
                .containsEntry("/link-ngan-agv", "/tin-tuc/" + AGV)
                .containsEntry("/en/tin-tuc/tieu-die%25cc%2589m-mu%25cc%2583-ba%25cc%2589o-hie%25cc%2589m"
                        + "-agv-chinh-ha%25cc%2583ng", "/en/tin-tuc/genuine-agv-motorcycle-helmets")
                .containsEntry("/tin-tuc/quan-giap-alpinestar-giup-duo%CC%A3c-gi-cho-ba%CC%A3n.html",
                        "/tin-tuc/" + ALPINESTARS)
                .containsEntry("/tin-tuc/" + ALPINESTARS + ".html", "/tin-tuc/" + ALPINESTARS)
                .containsEntry("/tin-tuc/danh-gia-non-ba%25cc%2589o-hie%25cc%2589m-full-face-hjc-tr1",
                        "/tin-tuc/" + HJC)
                .containsEntry("/khong-lien-quan", "/tin-tuc/bai-khac")
                .doesNotContainKey("/tin-tuc/" + HJC);
        assertThat(redirects.values()).doesNotContainAnyElementsOf(redirects.keySet());
        // Without an English slug the Vietnamese rule already serves /en/ in one hop.
        assertThat(redirects.keySet()).noneMatch(source -> source.startsWith("/en/") && source.contains("alpinestar"));

        assertThat(count("select count(*) from redirects where status_code <> 301 or not enabled")).isZero();
        assertThat(count("select hit_count from redirects where source_pattern = '/tin-tuc/%s.html'".formatted(AGV)))
                .isEqualTo(7);
        assertThat(count("""
                select count(*) from articles
                where (id, body, publish_status, published_at::date) in (
                    ('agv', 'Bài AGV', 'PUBLISHED', '2020-06-01'),
                    ('alpinestars', 'Bài Alpinestars', 'PUBLISHED', '2020-07-01'),
                    ('hjc', 'Bài HJC', 'DRAFT', '2020-08-01'),
                    ('other', 'Bài khác', 'PUBLISHED', '2020-09-01'))
                """)).isEqualTo(4);
    }

    @Test
    void cleanSlugAlreadyOwnedByAnotherArticleIsLeftAlone() throws Exception {
        statement.execute("update articles set slug_en = '%s' where id = 'other'".formatted(HJC));

        migrate();

        assertThat(slugs())
                .containsEntry("hjc", "danh-gia-non-ba%cc%89o-hie%cc%89m-full-face-hjc-tr1")
                .containsEntry("agv", AGV);
        assertThat(redirects().keySet()).noneMatch(source -> source.contains("hjc"));
    }

    private void migrate() throws Exception {
        try (var input = Objects.requireNonNull(
                getClass().getResourceAsStream("/db/migration/V1104__repair_imported_article_slugs.sql"))) {
            statement.execute(new String(input.readAllBytes(), StandardCharsets.UTF_8));
        }
    }

    private Map<String, String> slugs() throws SQLException {
        return pairs("select id, slug from articles");
    }

    private Map<String, String> redirects() throws SQLException {
        return pairs("select source_pattern, target_url from redirects");
    }

    private Map<String, String> pairs(String sql) throws SQLException {
        Map<String, String> pairs = new TreeMap<>();
        try (var rows = statement.executeQuery(sql)) {
            while (rows.next()) {
                pairs.put(rows.getString(1), rows.getString(2));
            }
        }
        return pairs;
    }

    private long count(String sql) throws SQLException {
        try (var rows = statement.executeQuery(sql)) {
            rows.next();
            return rows.getLong(1);
        }
    }
}
