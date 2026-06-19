package com.eazybuy.orderservice.service;

import com.eazybuy.orderservice.dto.OrderResponse;

public interface OrderService {

    OrderResponse createOrder(Long userId);
}
