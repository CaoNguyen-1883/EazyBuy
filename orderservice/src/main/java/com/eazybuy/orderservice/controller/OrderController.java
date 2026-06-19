package com.eazybuy.orderservice.controller;

import com.eazybuy.orderservice.dto.OrderResponse;
import com.eazybuy.orderservice.service.OrderService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @PostMapping
    public ResponseEntity<OrderResponse> createOrder(Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        OrderResponse response = orderService.createOrder(userId);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
