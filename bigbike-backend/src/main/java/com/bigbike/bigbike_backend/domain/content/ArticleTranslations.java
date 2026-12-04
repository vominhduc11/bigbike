package com.bigbike.bigbike_backend.domain.content;

import com.bigbike.bigbike_backend.domain.catalog.ImageAsset;

/** English translations for an article. Non-null only on admin detail reads (V138). */
public record ArticleTranslations(ArticleContent en) {

    public record ArticleContent(
            String title,
            String body,
            String seoTitle,
            String seoDescription,
            ImageAsset coverImage
    ) {}
}
