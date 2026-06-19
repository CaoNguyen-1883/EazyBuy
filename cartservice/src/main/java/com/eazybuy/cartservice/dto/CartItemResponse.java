package com.eazybuy.cartservice.dto;

import com.eazybuy.cartservice.entity.CartItem;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CartItemResponse {

    private Long id;
    private Long productId;
    private String productNameSnapshot;
    private BigDecimal priceSnapshot;
    private int quantity;
    private BigDecimal subTotal;

    public static CartItemResponse fromEntity(CartItem item) {
        BigDecimal subTotal = item.getPriceSnapshot() != null
                ? item.getPriceSnapshot().multiply(BigDecimal.valueOf(item.getQuantity()))
                : BigDecimal.ZERO;

        return new CartItemResponse(
                item.getId(),
                item.getProductId(),
                item.getProductNameSnapshot(),
                item.getPriceSnapshot(),
                item.getQuantity(),
                subTotal
        );
    }
}
