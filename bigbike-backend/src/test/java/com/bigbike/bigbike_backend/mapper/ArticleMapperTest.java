package com.bigbike.bigbike_backend.mapper;

import static org.assertj.core.api.Assertions.assertThat;

import com.bigbike.bigbike_backend.domain.catalog.ImageAsset;
import com.bigbike.bigbike_backend.persistence.entity.content.ArticleEntity;
import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;

class ArticleMapperTest {

    private final ArticleMapper mapper = Mappers.getMapper(ArticleMapper.class);

    @Test
    void sharedCoverNeverExposesItsVietnameseAltOnEnglishPages() {
        ArticleEntity article = articleWithVietnameseCover();

        ImageAsset english = mapper.toDomain(article, "en", false).coverImage();
        assertThat(english.url()).isEqualTo("/media/cover.jpg");
        assertThat(english.alt()).isNull();

        assertThat(mapper.toDomain(article, "vi", false).coverImage().alt()).isEqualTo("Ảnh bìa tiếng Việt");
    }

    @Test
    void sharedCoverUsesTheEditedEnglishAlt() {
        ArticleEntity article = articleWithVietnameseCover();
        article.setCoverImageAltEn("English cover");

        assertThat(mapper.toDomain(article, "en", false).coverImage().alt()).isEqualTo("English cover");
    }

    @Test
    void articleProductPictureKeepsItsVietnameseAltOffEnglishPages() {
        ArticleEntity article = articleWithVietnameseCover();
        article.setProductImageUrl("/media/product.jpg");
        article.setProductImageAlt("Ảnh sản phẩm");

        assertThat(mapper.toDomain(article, "en", false).productImage().alt()).isNull();
        assertThat(mapper.toDomain(article, "vi", false).productImage().alt()).isEqualTo("Ảnh sản phẩm");
    }

    private static ArticleEntity articleWithVietnameseCover() {
        ArticleEntity article = new ArticleEntity();
        article.setTitle("Tiêu đề");
        article.setCoverImageUrl("/media/cover.jpg");
        article.setCoverImageAlt("Ảnh bìa tiếng Việt");
        return article;
    }
}
