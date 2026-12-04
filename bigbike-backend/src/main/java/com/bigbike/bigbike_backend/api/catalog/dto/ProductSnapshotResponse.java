package com.bigbike.bigbike_backend.api.catalog.dto;

import com.bigbike.bigbike_backend.domain.catalog.ProductVariant;
import com.bigbike.bigbike_backend.domain.catalog.ProductPrice.VariantPriceSummary;
import com.fasterxml.jackson.annotation.JsonInclude;
import java.math.BigDecimal;
import java.util.List;

/**
 * Lightweight pricing/stock snapshot used by the storefront and mobile app to refresh the
 * "buy box" without re-fetching the full product payload.
 */
public record ProductSnapshotResponse(
        Pricing pricing,
        Stock stock,
        List<ProductVariant> variants
) {
    public record Pricing(
            BigDecimal retailPrice,
            BigDecimal salePrice,
            int discountPercent,
            String currency,
            @JsonInclude(JsonInclude.Include.NON_NULL) VariantPriceSummary variantPriceSummary
    ) {}

    public record Stock(
            String stockState,
            String label
    ) {}
}
