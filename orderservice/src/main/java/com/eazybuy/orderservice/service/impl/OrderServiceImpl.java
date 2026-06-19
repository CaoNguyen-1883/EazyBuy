package com.eazybuy.orderservice.service.impl;

import com.eazybuy.orderservice.client.CartServiceClient;
import com.eazybuy.orderservice.client.PaymentServiceClient;
import com.eazybuy.orderservice.client.ProductServiceClient;
import com.eazybuy.orderservice.dto.*;
import com.eazybuy.orderservice.entity.Order;
import com.eazybuy.orderservice.entity.OrderItem;
import com.eazybuy.orderservice.exception.EmptyCartException;
import com.eazybuy.orderservice.exception.PaymentFailedException;
import com.eazybuy.orderservice.repository.OrderRepository;
import com.eazybuy.orderservice.service.OrderService;
import feign.FeignException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class OrderServiceImpl implements OrderService {

    private final CartServiceClient cartServiceClient;
    private final ProductServiceClient productServiceClient;
    private final PaymentServiceClient paymentServiceClient;
    private final OrderRepository orderRepository;

    @Override
    @Transactional
    public OrderResponse createOrder(Long userId) {
        log.info("Creating order for userId={}", userId);

        // Step 1: Fetch cart
        CartResponse cart;
        try {
            cart = cartServiceClient.getCart();
        } catch (FeignException.NotFound e) {
            throw new EmptyCartException("Cart is empty for user: " + userId);
        }

        if (cart.getItems() == null || cart.getItems().isEmpty()) {
            throw new EmptyCartException("Cart is empty for user: " + userId);
        }

        // Step 2: Re-validate each item against live catalog, deduct stock
        Map<Long, Integer> decrementedQuantities = new LinkedHashMap<>();
        List<OrderItem> orderItems = new ArrayList<>();
        BigDecimal totalAmount = BigDecimal.ZERO;

        try {
            for (CartItemResponse cartItem : cart.getItems()) {
                Map<String, Object> productRaw = productServiceClient.getProduct(cartItem.getProductId());

                String productName = (String) productRaw.get("name");
                Boolean isActive = (Boolean) productRaw.get("isActive");
                BigDecimal unitPrice = new BigDecimal(productRaw.get("price").toString());

                if (isActive == null || !isActive) {
                    throw new EmptyCartException("Product " + cartItem.getProductId() + " is no longer available");
                }

                // Step 3: Atomic stock decrement
                productServiceClient.decrementStock(cartItem.getProductId(), cartItem.getQuantity());
                decrementedQuantities.put(cartItem.getProductId(), cartItem.getQuantity());

                // Use live catalog price
                int qty = cartItem.getQuantity();
                BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(qty));

                orderItems.add(OrderItem.builder()
                        .productId(cartItem.getProductId())
                        .productNameSnapshot(productName)
                        .unitPriceSnapshot(unitPrice)
                        .quantity(qty)
                        .lineTotal(lineTotal)
                        .build());

                totalAmount = totalAmount.add(lineTotal);
            }
        } catch (FeignException.Conflict e) {
            // Step 3b: Compensation — rollback stock for already decremented items
            rollbackAll(decrementedQuantities);
            throw new PaymentFailedException("Insufficient stock for one or more products");
        } catch (Exception e) {
            rollbackAll(decrementedQuantities);
            throw new RuntimeException("Order validation failed: " + e.getMessage(), e);
        }

        // Step 4: Persist order as PENDING
        Order order = Order.builder()
                .userId(userId)
                .status(Order.OrderStatus.PENDING)
                .totalAmount(totalAmount)
                .build();

        for (OrderItem item : orderItems) {
            item.setOrder(order);
        }
        order.setItems(orderItems);
        order = orderRepository.save(order);
        log.info("Order created: id={}, status=PENDING, total={}", order.getId(), totalAmount);

        // Step 5: Payment will be processed externally via VNPay callback
        // Order stays PENDING until payment is verified by /payments/verify

        try {
            cartServiceClient.clearCart();
            log.info("Cart cleared for userId={}", userId);
        } catch (Exception e) {
            log.error("[CLEANUP ERROR] Failed to clear cart for order ID: {} (userId={})",
                    order.getId(), userId, e);
        }

        return OrderResponse.fromEntity(order);
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrderResponse> findByUser(Long userId) {
        return orderRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(OrderResponse::fromEntity).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrderResponse> findAll() {
        return orderRepository.findAll().stream()
                .map(OrderResponse::fromEntity).toList();
    }

    @Override
    public void updateStatus(Long id, String status) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Order not found: " + id));
        order.setStatus(Order.OrderStatus.valueOf(status));
        orderRepository.save(order);
        log.info("Order status updated: id={}, status={}", id, status);
    }

    private void rollbackAll(Map<Long, Integer> quantities) {
        for (Map.Entry<Long, Integer> entry : quantities.entrySet()) {
            try {
                productServiceClient.restoreStock(entry.getKey(), entry.getValue());
                log.info("Stock restored: productId={}, qty={}", entry.getKey(), entry.getValue());
            } catch (Exception e) {
                log.error("Failed to restore stock for productId={}", entry.getKey(), e);
            }
        }
    }
}
