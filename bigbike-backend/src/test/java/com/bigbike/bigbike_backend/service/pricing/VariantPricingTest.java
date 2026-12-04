package com.bigbike.bigbike_backend.service.pricing;

import static org.assertj.core.api.Assertions.assertThat;

import com.bigbike.bigbike_backend.persistence.entity.catalog.ProductEntity;
import com.bigbike.bigbike_backend.persistence.entity.catalog.ProductVariantEntity;
import com.bigbike.bigbike_backend.domain.catalog.ProductPrice;
import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Stream;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.api.Test;

class VariantPricingTest {

    @Test
    void choiceWithoutRetailPriceCannotBePurchased() {
        ProductEntity product = productWithPrice(BigDecimal.valueOf(100), BigDecimal.valueOf(80));
        ProductVariantEntity variant = variantWithPrice(null, null);

        assertThat(VariantPricing.regularPrice(product, variant)).isNull();
        assertThat(VariantPricing.salePrice(product, variant)).isNull();
        assertThat(VariantPricing.resolveUnitPrice(product, variant)).isNull();
    }

    @Test
    void variantWithOwnRetailPrice_usesOwnPriceAndOwnSale() {
        ProductEntity product = productWithPrice(BigDecimal.valueOf(100), BigDecimal.valueOf(80));
        ProductVariantEntity variant = variantWithPrice(BigDecimal.valueOf(120), BigDecimal.valueOf(110));

        assertThat(VariantPricing.regularPrice(product, variant)).isEqualByComparingTo("120");
        assertThat(VariantPricing.salePrice(product, variant)).isEqualByComparingTo("110");
        assertThat(VariantPricing.resolveUnitPrice(product, variant)).isEqualByComparingTo("110.00");
    }

    @Test
    void variantWithOwnRetailPriceButNoOwnSale_neverFallsBackToProductSale() {
        // Confirmed owner decision (2026-07-07): a self-priced variant with no sale of its own has
        // no sale at all — it must NOT pick up the product's salePrice.
        ProductEntity product = productWithPrice(BigDecimal.valueOf(100), BigDecimal.valueOf(80));
        ProductVariantEntity variant = variantWithPrice(BigDecimal.valueOf(120), null);

        assertThat(VariantPricing.regularPrice(product, variant)).isEqualByComparingTo("120");
        assertThat(VariantPricing.salePrice(product, variant)).isNull();
        assertThat(VariantPricing.resolveUnitPrice(product, variant)).isEqualByComparingTo("120.00");
    }

    @Test
    void productWithoutChoicesUsesItsOwnPrice() {
        ProductEntity product = productWithPrice(BigDecimal.valueOf(100), null);
        assertThat(VariantPricing.regularPrice(product, null)).isEqualByComparingTo("100");
        assertThat(VariantPricing.salePrice(product, null)).isNull();
        assertThat(VariantPricing.resolveUnitPrice(product, null)).isEqualByComparingTo("100.00");
    }

    @ParameterizedTest
    @MethodSource("priceCases")
    void choicePricesUseEligibleStockAndCommonDiscount(List<ProductVariantEntity> choices,
            Long min, Long max, Integer discount, Long strikeThrough) {
        ProductEntity product = productWithPrice(BigDecimal.valueOf(9_999_999), BigDecimal.valueOf(100));
        product.setVariants(choices);

        ProductPrice.VariantPriceSummary summary = VariantPricing.productPrice(product).variantPriceSummary();

        assertThat(summary.minPrice()).isEqualTo(price(min));
        assertThat(summary.maxPrice()).isEqualTo(price(max));
        assertThat(summary.discountPercent()).isEqualTo(discount);
        assertThat(summary.strikeThroughPrice()).isEqualTo(price(strikeThrough));
    }

    static Stream<Arguments> priceCases() {
        var a = choice("a", 150_000L, null, true);
        var b = choice("b", 250_000L, null, true);
        return Stream.of(
                Arguments.of(List.of(choice("a", 1_000_000L, null, true), choice("b", 1_000_000L, null, true)),
                        1_000_000L, 1_000_000L, null, null),
                Arguments.of(List.of(a, b, choice("c", 350_000L, null, true)), 150_000L, 350_000L, null, null),
                Arguments.of(List.of(a, b, choice("c", 350_000L, null, false)), 150_000L, 250_000L, null, null),
                Arguments.of(List.of(choice("a", 150_000L, null, false), choice("b", 350_000L, null, false)),
                        150_000L, 350_000L, null, null),
                Arguments.of(List.of(choice("a", 700_000L, 350_000L, true), choice("b", 1_100_000L, 550_000L, true),
                        choice("c", 2_300_000L, 1_150_000L, true)), 350_000L, 1_150_000L, 50, null),
                Arguments.of(List.of(choice("a", 9_200_000L, 3_900_000L, true), choice("b", 9_200_000L, 3_900_000L, true)),
                        3_900_000L, 3_900_000L, 58, 9_200_000L),
                Arguments.of(List.of(choice("a", 1_000_000L, 800_000L, true), choice("b", 1_000_000L, null, true)),
                        800_000L, 1_000_000L, null, null),
                Arguments.of(List.of(choice("a", 3_490_000L, 3_190_000L, true), choice("b", 3_190_000L, null, true)),
                        3_190_000L, 3_190_000L, null, null),
                Arguments.of(List.of(choice("a", null, null, true), choice("b", 150_000L, null, false)),
                        null, null, null, null));
    }

    private static ProductVariantEntity choice(String id, Long retail, Long sale, boolean available) {
        var choice = variantWithPrice(price(retail), price(sale));
        choice.setId(id);
        choice.setAvailable(available);
        return choice;
    }

    private static BigDecimal price(Long value) {
        return value == null ? null : BigDecimal.valueOf(value);
    }

    private static ProductEntity productWithPrice(BigDecimal retailPrice, BigDecimal salePrice) {
        ProductEntity product = new ProductEntity();
        product.setRetailPrice(retailPrice);
        product.setSalePrice(salePrice);
        return product;
    }

    private static ProductVariantEntity variantWithPrice(BigDecimal retailPrice, BigDecimal salePrice) {
        ProductVariantEntity variant = new ProductVariantEntity();
        variant.setRetailPrice(retailPrice);
        variant.setSalePrice(salePrice);
        return variant;
    }
}
