package com.bigbike.bigbike_backend.service.pricing;

import com.bigbike.bigbike_backend.domain.catalog.Product;
import com.bigbike.bigbike_backend.domain.catalog.ProductPrice;
import com.bigbike.bigbike_backend.domain.catalog.ProductPrice.VariantPriceSummary;
import com.bigbike.bigbike_backend.persistence.entity.catalog.ProductEntity;
import com.bigbike.bigbike_backend.persistence.entity.catalog.ProductVariantEntity;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

/** Prices for an individual choice and the eligible choice set (PRODUCT_RULE_013/023). */
public final class VariantPricing {

    private VariantPricing() {}

    public static boolean isPositive(BigDecimal price) {
        return price != null && price.signum() > 0;
    }

    public static BigDecimal validSale(BigDecimal retail, BigDecimal sale) {
        return isPositive(sale) && retail != null && sale.compareTo(retail) < 0 ? sale : null;
    }

    public static BigDecimal sellingPrice(ProductPrice price) {
        if (price == null) return null;
        BigDecimal sale = validSale(price.retailPrice(), price.salePrice());
        return sale == null ? price.retailPrice() : sale;
    }

    public static BigDecimal resolveUnitPrice(ProductEntity product, ProductVariantEntity variant) {
        BigDecimal retail = regularPrice(product, variant);
        if (variant != null && !isPositive(retail)) return null;
        BigDecimal sale = salePrice(product, variant);
        return (sale == null ? retail : sale).setScale(2, RoundingMode.HALF_UP);
    }

    public static BigDecimal regularPrice(ProductEntity product, ProductVariantEntity variant) {
        return variant == null ? product.getRetailPrice() : variant.getRetailPrice();
    }

    public static BigDecimal salePrice(ProductEntity product, ProductVariantEntity variant) {
        return variant == null ? product.getSalePrice()
                : validSale(variant.getRetailPrice(), variant.getSalePrice());
    }

    public static ProductPrice choicePrice(ProductVariantEntity variant, String currency) {
        return isPositive(variant.getRetailPrice())
                ? new ProductPrice(variant.getRetailPrice(), salePrice(null, variant),
                        variant.getCurrency() == null ? currency : variant.getCurrency())
                : null;
    }

    private record ChoicePrice(String id, boolean available, ProductPrice price) {
        BigDecimal sellingPrice() {
            return VariantPricing.sellingPrice(price);
        }
    }

    private static List<ChoicePrice> eligibleChoices(List<ChoicePrice> choices) {
        boolean anyAvailable = choices.stream().anyMatch(ChoicePrice::available);
        return choices.stream()
                .filter(choice -> !anyAvailable || choice.available())
                .filter(choice -> choice.price() != null && isPositive(choice.price().retailPrice()))
                .toList();
    }

    public static ProductPrice productPrice(ProductEntity product) {
        ProductPrice parentPrice = new ProductPrice(product.getRetailPrice(), product.getSalePrice(), product.getCurrency());
        if (product.getVariants() == null || product.getVariants().isEmpty()) return parentPrice;
        List<ChoicePrice> choices = product.getVariants().stream()
                .map(choice -> new ChoicePrice(choice.getId(), choice.isAvailable(), choicePrice(choice, parentPrice.currency())))
                .toList();
        return summarize(parentPrice, choices);
    }

    public static ProductPrice productPrice(Product product) {
        ProductPrice parentPrice = product.price();
        if (parentPrice != null && parentPrice.variantPriceSummary() != null) return parentPrice;
        List<ChoicePrice> choices = choicesOf(product);
        return choices.isEmpty() ? parentPrice : summarize(parentPrice, choices);
    }

    private static List<ChoicePrice> choicesOf(Product product) {
        if (product.variants() == null) return List.of();
        return product.variants().stream()
                .filter(Objects::nonNull)
                .map(choice -> new ChoicePrice(choice.id(), choice.isAvailable(), choice.price()))
                .toList();
    }

    private static ProductPrice summarize(ProductPrice parentPrice, List<ChoicePrice> choices) {
        String currency = parentPrice == null || parentPrice.currency() == null ? "VND" : parentPrice.currency();
        List<ChoicePrice> eligible = eligibleChoices(choices);
        if (eligible.isEmpty()) {
            return new ProductPrice(null, null, currency, new VariantPriceSummary(null, null, null, null));
        }
        ChoicePrice cheapest = eligible.stream().min(Comparator.comparing(ChoicePrice::sellingPrice)
                .thenComparing(ChoicePrice::id, Comparator.nullsLast(Comparator.naturalOrder()))).orElseThrow();
        BigDecimal min = cheapest.sellingPrice();
        BigDecimal max = eligible.stream().map(ChoicePrice::sellingPrice).max(Comparator.naturalOrder()).orElseThrow();
        BigDecimal retail = cheapest.price().retailPrice();
        BigDecimal sale = validSale(retail, cheapest.price().salePrice());
        Integer discount = discountPercent(cheapest.price());
        Integer commonDiscount = discount != null
                && eligible.stream().allMatch(choice -> discount.equals(discountPercent(choice.price()))) ? discount : null;
        BigDecimal strikeThrough = commonDiscount != null && min.compareTo(max) == 0
                && eligible.stream().allMatch(choice -> choice.price().retailPrice().compareTo(retail) == 0)
                ? retail : null;
        return new ProductPrice(retail, sale, currency, new VariantPriceSummary(min, max, commonDiscount, strikeThrough));
    }

    private static Integer discountPercent(ProductPrice price) {
        BigDecimal retail = price.retailPrice();
        BigDecimal sale = validSale(retail, price.salePrice());
        return sale == null ? null
                : retail.subtract(sale).movePointRight(2).divide(retail, 0, RoundingMode.HALF_UP).intValueExact();
    }

    public static List<BigDecimal> sellingPrices(Product product) {
        List<ChoicePrice> choices = choicesOf(product);
        if (!choices.isEmpty()) return eligibleChoices(choices).stream().map(ChoicePrice::sellingPrice).toList();
        BigDecimal price = sellingPrice(product.price());
        return price == null ? List.of() : List.of(price);
    }

    public static boolean matchesPrice(Product product, Long minPrice, Long maxPrice) {
        if (minPrice == null && maxPrice == null) return true;
        BigDecimal lower = minPrice == null ? null : BigDecimal.valueOf(minPrice);
        BigDecimal upper = maxPrice == null ? null : BigDecimal.valueOf(maxPrice);
        return sellingPrices(product).stream().anyMatch(price ->
                (lower == null || price.compareTo(lower) >= 0) && (upper == null || price.compareTo(upper) <= 0));
    }

    public static BigDecimal sortPrice(Product product, boolean descending) {
        ProductPrice price = productPrice(product);
        if (price == null || price.variantPriceSummary() == null) return sellingPrice(price);
        return descending ? price.variantPriceSummary().maxPrice() : price.variantPriceSummary().minPrice();
    }
}
