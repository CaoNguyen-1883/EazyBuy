package com.eazybuy.cartservice.service.impl;

import com.eazybuy.cartservice.client.ProductServiceClient;
import com.eazybuy.cartservice.dto.CartResponse;
import com.eazybuy.cartservice.dto.ProductSummary;
import com.eazybuy.cartservice.entity.Cart;
import com.eazybuy.cartservice.entity.CartItem;
import com.eazybuy.cartservice.exception.CartNotFoundException;
import com.eazybuy.cartservice.exception.ProductUnavailableException;
import com.eazybuy.cartservice.repository.CartItemRepository;
import com.eazybuy.cartservice.repository.CartRepository;
import com.eazybuy.cartservice.service.CartService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class CartServiceImpl implements CartService {

    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductServiceClient productServiceClient;

    @Override
    public CartResponse addItem(Long userId, Long productId, int quantity) {
        log.debug("Adding item: userId={}, productId={}, quantity={}", userId, productId, quantity);

        // 1. Call Feign to validate product and get snapshot data
        ProductSummary product = productServiceClient.getProduct(productId);

        if (product.getIsActive() == null || !product.getIsActive()) {
            throw new ProductUnavailableException("Product is inactive or unavailable");
        }

        // 2. Find or create user's cart
        Cart cart = cartRepository.findByUserId(userId)
                .orElseGet(() -> {
                    Cart newCart = Cart.builder().userId(userId).build();
                    return cartRepository.save(newCart);
                });

        // 3. Check if product already in cart
        Optional<CartItem> existingItem = cartItemRepository
                .findByCartIdAndProductId(cart.getId(), productId);

        if (existingItem.isPresent()) {
            CartItem item = existingItem.get();
            item.setQuantity(item.getQuantity() + quantity);
            item.setPriceSnapshot(product.getPrice()); // Update to latest price
            item.setProductNameSnapshot(product.getName());
            cartItemRepository.save(item);
            log.info("Updated cart item: productId={}, newQty={}", productId, item.getQuantity());
        } else {
            CartItem item = CartItem.builder()
                    .cart(cart)
                    .productId(productId)
                    .productNameSnapshot(product.getName())
                    .priceSnapshot(product.getPrice())
                    .quantity(quantity)
                    .build();
            cartItemRepository.save(item);
            log.info("Added new cart item: productId={}, qty={}", productId, quantity);
        }

        // 4. Reload cart with items
        Cart reloaded = cartRepository.findById(cart.getId())
                .orElseThrow(() -> new CartNotFoundException(userId));
        return CartResponse.fromEntity(reloaded);
    }

    @Override
    @Transactional(readOnly = true)
    public CartResponse getCart(Long userId) {
        log.debug("Getting cart: userId={}", userId);

        Cart cart = cartRepository.findByUserId(userId)
                .orElseThrow(() -> new CartNotFoundException(userId));

        return CartResponse.fromEntity(cart);
    }

    @Override
    public void clearCart(Long userId) {
        Cart cart = cartRepository.findByUserId(userId)
                .orElseThrow(() -> new CartNotFoundException(userId));
        cartRepository.delete(cart);
        log.info("Cart cleared: userId={}", userId);
    }

    @Override
    public void removeItem(Long userId, Long itemId) {
        Cart cart = cartRepository.findByUserId(userId)
                .orElseThrow(() -> new CartNotFoundException(userId));
        CartItem item = cart.getItems().stream()
                .filter(i -> i.getId().equals(itemId))
                .findFirst()
                .orElseThrow(() -> new CartNotFoundException(userId));
        cart.getItems().remove(item);
        cartRepository.save(cart);
        log.info("Cart item removed: userId={}, itemId={}", userId, itemId);
    }

    @Override
    public CartResponse updateQuantity(Long userId, Long itemId, int quantity) {
        Cart cart = cartRepository.findByUserId(userId)
                .orElseThrow(() -> new CartNotFoundException(userId));
        CartItem item = cart.getItems().stream()
                .filter(i -> i.getId().equals(itemId))
                .findFirst()
                .orElseThrow(() -> new CartNotFoundException(userId));
        item.setQuantity(quantity);
        cartRepository.save(cart);
        return CartResponse.fromEntity(cartRepository.findById(cart.getId())
                .orElseThrow(() -> new CartNotFoundException(userId)));
    }
}
