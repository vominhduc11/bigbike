package com.bigbike.bigbike_backend.repository.catalog;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.bigbike.bigbike_backend.domain.catalog.GalleryMedia;
import com.bigbike.bigbike_backend.domain.catalog.ImageAsset;
import com.bigbike.bigbike_backend.domain.catalog.Product;
import com.bigbike.bigbike_backend.domain.catalog.PublishStatus;
import com.bigbike.bigbike_backend.domain.catalog.VideoAsset;
import com.bigbike.bigbike_backend.persistence.entity.catalog.ProductEntity;
import com.bigbike.bigbike_backend.persistence.entity.catalog.ProductVariantEntity;
import com.bigbike.bigbike_backend.persistence.entity.catalog.ProductVariantGalleryImageEntity;
import com.bigbike.bigbike_backend.persistence.entity.catalog.ProductVariantOptionEntity;
import com.bigbike.bigbike_backend.persistence.repository.catalog.ProductJpaRepository;
import com.bigbike.bigbike_backend.service.catalog.CatalogColorAccessibilityLabelService;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** SEO_RULE_019: English pages name product pictures from the product, never from the stored Vietnamese ALT. */
class ProductPictureAltLanguageTest {

    private static final String[] VIETNAMESE_ALTS = {
            "ảnh đại diện", "ảnh trong dải", "ảnh bìa video trong dải", "ảnh bìa video",
            "ảnh lựa chọn", "ảnh dải lựa chọn", "ảnh sản phẩm liên quan"
    };

    private final ProductJpaRepository products = mock(ProductJpaRepository.class);
    private final JpaCatalogReadRepository repository = new JpaCatalogReadRepository(
            products, null, null, null, null, mock(CatalogColorAccessibilityLabelService.class));

    @BeforeEach
    void seed() {
        when(products.findById("helmet")).thenReturn(Optional.of(helmet()));
    }

    @Test
    void englishReadsKeepThePicturesButDropTheirVietnameseAlt() {
        List<ImageAsset> pictures = pictures(repository.findProductByIdPublicView("helmet", "en").orElseThrow());

        assertThat(pictures).hasSize(VIETNAMESE_ALTS.length).allSatisfy(picture -> {
            assertThat(picture.alt()).isNull();
            assertThat(picture.url()).startsWith("/media/");
        });
        assertThat(repository.findProductByIdPublicViewForListing("helmet", "en").orElseThrow().image().alt()).isNull();
    }

    @Test
    void vietnameseAndAdminReadsKeepTheStoredAlt() {
        assertThat(pictures(repository.findProductByIdPublicView("helmet", "vi").orElseThrow()))
                .extracting(ImageAsset::alt).containsExactly(VIETNAMESE_ALTS);
        assertThat(pictures(repository.findProductById("helmet").orElseThrow()))
                .extracting(ImageAsset::alt).containsExactly(VIETNAMESE_ALTS);
        assertThat(repository.findProductByIdPublicViewForListing("helmet", "vi").orElseThrow().image().alt())
                .isEqualTo("ảnh đại diện");
    }

    private static List<ImageAsset> pictures(Product product) {
        return Stream.of(
                Stream.of(product.image()),
                product.gallery().stream().map(GalleryMedia::image),
                product.videos().stream().map(VideoAsset::thumbnail),
                product.variants().stream().flatMap(variant -> Stream.concat(
                        Stream.of(variant.image()), variant.gallery().stream().map(GalleryMedia::image))),
                product.relatedProducts().stream().map(Product::image)
        ).flatMap(stream -> stream).toList();
    }

    private static ProductEntity helmet() {
        ProductEntity related = product("gloves", "ảnh sản phẩm liên quan");
        ProductEntity helmet = product("helmet", "ảnh đại diện");
        helmet.setRelatedProducts(List.of(related));
        helmet.setGallery(List.of(
                GalleryMedia.ofImage(picture("ảnh trong dải")),
                GalleryMedia.ofVideo(picture("ảnh bìa video trong dải"), "https://www.youtube.com/watch?v=a", "youtube")));
        helmet.setVideos(List.of(new VideoAsset(
                "video", "https://www.youtube.com/watch?v=b", "Video", picture("ảnh bìa video"), "youtube", null)));

        ProductVariantOptionEntity color = new ProductVariantOptionEntity();
        color.setOptionName("Màu sắc");
        color.setOptionValue("Đen");
        ProductVariantGalleryImageEntity choicePicture = new ProductVariantGalleryImageEntity();
        choicePicture.setImageUrl("/media/choice-gallery.jpg");
        choicePicture.setImageAlt("ảnh dải lựa chọn");
        ProductVariantEntity choice = new ProductVariantEntity();
        choice.setId("black");
        choice.setImageUrl("/media/choice.jpg");
        choice.setImageAlt("ảnh lựa chọn");
        choice.setOptions(List.of(color));
        choice.setGallery(List.of(choicePicture));
        helmet.setVariants(List.of(choice));
        return helmet;
    }

    private static ProductEntity product(String id, String alt) {
        ProductEntity product = new ProductEntity();
        product.setId(id);
        product.setSlug(id);
        product.setName("Mũ bảo hiểm");
        product.setNameEn("Helmet");
        product.setPublishStatus(PublishStatus.PUBLISHED);
        product.setImageUrl("/media/" + id + ".jpg");
        product.setImageAlt(alt);
        return product;
    }

    private static ImageAsset picture(String alt) {
        return new ImageAsset(null, "/media/picture.jpg", alt, 800, 800, "image/jpeg");
    }
}
