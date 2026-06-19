package com.eazybuy.cartservice.service;

import com.eazybuy.cartservice.dto.CartResponse;

public interface CartService {

    CartResponse addItem(Long userId, Long productId, int quantity);

    CartResponse getCart(Long userId);

    void clearCart(Long userId);

    void removeItem(Long userId, Long itemId);

    CartResponse updateQuantity(Long userId, Long itemId, int quantity);
}
