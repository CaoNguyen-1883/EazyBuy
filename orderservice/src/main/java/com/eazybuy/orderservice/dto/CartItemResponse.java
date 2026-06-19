package com.eazybuy.orderservice.dto;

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
}
