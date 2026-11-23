package com.bigbike.bigbike_backend.service.cart;

import com.bigbike.bigbike_backend.persistence.entity.commerce.cart.CartEntity;
import com.bigbike.bigbike_backend.persistence.entity.commerce.cart.CartItemEntity;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import org.springframework.stereotype.Component;

@Component
public class CartCalculator {

    private static final int SCALE = 2;
    private static final RoundingMode ROUNDING = RoundingMode.HALF_UP;
    private static final BigDecimal SHIPPING_FEE = BigDecimal.valueOf(30_000).setScale(SCALE);

    public void recalculateItem(CartItemEntity item) {
        BigDecimal subtotal = item.getUnitPrice()
                .multiply(BigDecimal.valueOf(item.getQuantity()))
                .setScale(SCALE, ROUNDING);
        item.setLineSubtotal(subtotal);
        item.setLineDiscount(BigDecimal.ZERO.setScale(SCALE, ROUNDING));
        item.setLineTotal(subtotal.subtract(item.getLineDiscount()).setScale(SCALE, ROUNDING));
    }

    public void recalculateCart(CartEntity cart, List<CartItemEntity> items) {
        BigDecimal subtotal = items.stream()
                .map(CartItemEntity::getLineSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(SCALE, ROUNDING);
        BigDecimal itemDiscount = items.stream()
                .map(CartItemEntity::getLineDiscount)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(SCALE, ROUNDING);
        // Coupons removed (owner decision 2026-06-23): discount is item-level only, always ZERO at cart level.
        BigDecimal totalDiscount = itemDiscount.setScale(SCALE, ROUNDING);

        cart.setSubtotalAmount(subtotal);
        cart.setDiscountAmount(totalDiscount);
        cart.setShippingAmount(items.isEmpty() ? BigDecimal.ZERO.setScale(SCALE) : SHIPPING_FEE);
        cart.setFeeAmount(BigDecimal.ZERO.setScale(SCALE, ROUNDING));
        cart.setTotalAmount(
                subtotal.subtract(totalDiscount)
                        .max(BigDecimal.ZERO)
                        .add(cart.getShippingAmount())
                        .add(cart.getFeeAmount())
                        .setScale(SCALE, ROUNDING)
        );
    }
}
