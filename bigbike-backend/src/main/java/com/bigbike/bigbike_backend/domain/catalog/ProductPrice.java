package com.bigbike.bigbike_backend.domain.catalog;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.math.BigDecimal;

public record ProductPrice(
        BigDecimal retailPrice,
        BigDecimal salePrice,
        String currency,
        @JsonInclude(JsonInclude.Include.NON_NULL) VariantPriceSummary variantPriceSummary
) {
    public ProductPrice(BigDecimal retailPrice, BigDecimal salePrice, String currency) {
        this(retailPrice, salePrice, currency, null);
    }

    public record VariantPriceSummary(
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Integer discountPercent,
            BigDecimal strikeThroughPrice
    ) {}
}
