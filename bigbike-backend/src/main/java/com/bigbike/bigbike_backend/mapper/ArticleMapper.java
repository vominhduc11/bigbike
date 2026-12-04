package com.bigbike.bigbike_backend.mapper;

import com.bigbike.bigbike_backend.domain.catalog.DescriptionBlock;
import com.bigbike.bigbike_backend.domain.catalog.ImageAsset;
import com.bigbike.bigbike_backend.domain.catalog.PublishStatus;
import com.bigbike.bigbike_backend.domain.catalog.SeoIndexPolicy;
import com.bigbike.bigbike_backend.domain.catalog.SeoMeta;
import com.bigbike.bigbike_backend.domain.content.AdminContentItem;
import com.bigbike.bigbike_backend.domain.content.Article;
import com.bigbike.bigbike_backend.domain.content.ArticleTranslations;
import com.bigbike.bigbike_backend.persistence.entity.content.ArticleEntity;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.InheritConfiguration;
import org.mapstruct.ReportingPolicy;
import java.util.List;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)
public interface ArticleMapper {

    @Mapping(target = "type", constant = "ARTICLE")
    @Mapping(target = "parentId", ignore = true)
    @Mapping(target = "heroImage", ignore = true)
    @Mapping(target = "heroTitle", ignore = true)
    @Mapping(target = "heroDescription", ignore = true)
    @Mapping(target = "heroKicker", ignore = true)
    AdminContentItem toAdminContentItem(Article article);

    @InheritConfiguration(name = "toAdminContentItem")
    @Mapping(target = "bodyBlocks", expression = "java(editableBlocks(article))")
    AdminContentItem toEditableContentItem(Article article);

    default List<DescriptionBlock> editableBlocks(Article article) {
        if (article.bodyBlocks() != null && !article.bodyBlocks().isEmpty()) return article.bodyBlocks();
        if (article.body() == null || article.body().isBlank()) return article.bodyBlocks();
        return new com.bigbike.bigbike_backend.service.content.BodyBlockParser().parseArticleHtmlToBlocks(article.body());
    }

    default Article toDomain(ArticleEntity entity, String locale, boolean includeTranslations) {
        if (entity == null) {
            return null;
        }
        return new Article(
                entity.getId(),
                entity.getSlug(),
                entity.getSlugEn(),
                pick(entity.getTitle(), entity.getTitleEn(), locale),
                pick(entity.getBody(), entity.getBodyEn(), locale),
                articleCover(entity, locale),
                // SEO_RULE_019: stored in Vietnamese only; null lets the web use the title.
                toImageAsset(null, entity.getProductImageUrl(),
                        "en".equals(locale) ? null : entity.getProductImageAlt(), null, null, null),
                entity.getPublishStatus(),
                entity.isFeatured(),
                entity.isHomeExperience(),
                toSeoMeta(
                        pick(entity.getSeoTitle(), entity.getSeoTitleEn(), locale),
                        pick(entity.getSeoDescription(), entity.getSeoDescriptionEn(), locale),
                        entity.getSeoCanonicalUrl(),
                        entity.getSeoOgImageId(),
                        entity.getSeoOgImageUrl(),
                        entity.getSeoOgImageAlt(),
                        entity.getSeoOgImageWidth(),
                        entity.getSeoOgImageHeight(),
                        entity.getSeoOgImageMimeType(),
                        // V371: cờ tách theo ngôn ngữ + ngưỡng đủ nội dung EN (SEO_RULE_001/002).
                        SeoIndexPolicy.resolveNoIndex(
                                locale,
                                entity.isSeoNoIndex(),
                                entity.isSeoNoIndexEn(),
                                SeoIndexPolicy.articleEnglishReady(entity.getTitleEn(), entity.getBodyEn())
                        )
                ),
                includeTranslations ? toArticleTranslations(entity) : null,
                entity.getPublishedAt(),
                entity.getCreatedAt(),
                entity.getUpdatedAt(),
                includeTranslations ? entity.getBodyBlocks() : null
        );
    }

    private ImageAsset articleCover(ArticleEntity entity, String locale) {
        if ("en".equals(locale) && entity.getCoverImageUrlEn() != null && !entity.getCoverImageUrlEn().isBlank()) {
            return toImageAsset(null, entity.getCoverImageUrlEn(), entity.getCoverImageAltEn(), null, null, null);
        }
        // SEO_RULE_019: the shared cover's stored ALT is Vietnamese; null lets the web use the title.
        String alt = "en".equals(locale) ? entity.getCoverImageAltEn() : entity.getCoverImageAlt();
        return toImageAsset(entity.getCoverImageId(), entity.getCoverImageUrl(), alt,
                entity.getCoverImageWidth(), entity.getCoverImageHeight(), entity.getCoverImageMimeType());
    }

    private String pick(String base, String en, String locale) {
        return "en".equals(locale) && en != null && !en.isBlank() ? en : base;
    }

    private ImageAsset toImageAsset(
            String id, String url, String alt, Integer width, Integer height, String mimeType) {
        if (url == null || url.isBlank()) {
            return null;
        }
        return new ImageAsset(id, url, alt, width, height, mimeType);
    }

    private SeoMeta toSeoMeta(
            String title, String description, String canonicalUrl,
            String ogImageId, String ogImageUrl, String ogImageAlt,
            Integer ogImageWidth, Integer ogImageHeight, String ogImageMimeType,
            boolean noIndex) {
        if (!noIndex
                && (title == null || title.isBlank())
                && (description == null || description.isBlank())
                && (canonicalUrl == null || canonicalUrl.isBlank())
                && (ogImageUrl == null || ogImageUrl.isBlank())) {
            return null;
        }
        return new SeoMeta(
                title, description, canonicalUrl,
                toImageAsset(ogImageId, ogImageUrl, ogImageAlt, ogImageWidth, ogImageHeight, ogImageMimeType),
                noIndex);
    }

    private ArticleTranslations toArticleTranslations(ArticleEntity entity) {
        return new ArticleTranslations(
                new ArticleTranslations.ArticleContent(
                        entity.getTitleEn(),
                        entity.getBodyEn(),
                        entity.getSeoTitleEn(),
                        entity.getSeoDescriptionEn(),
                        toImageAsset(null, entity.getCoverImageUrlEn(), entity.getCoverImageAltEn(), null, null, null)
                )
        );
    }
}
