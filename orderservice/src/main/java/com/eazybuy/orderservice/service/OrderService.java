package com.eazybuy.orderservice.service;

import com.eazybuy.orderservice.dto.OrderResponse;

import java.util.List;

public interface OrderService {

    OrderResponse createOrder(Long userId);

    List<OrderResponse> findByUser(Long userId);

    List<OrderResponse> findAll();

    void updateStatus(Long id, String status);
}
