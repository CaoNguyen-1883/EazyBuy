package com.eazybuy.orderservice.client;

import com.eazybuy.orderservice.dto.CartResponse;
import com.eazybuy.orderservice.config.FeignConfig;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;

@FeignClient(name = "cart-service", configuration = FeignConfig.class)
public interface CartServiceClient {

    @GetMapping("/api/v1/cart")
    CartResponse getCart();

    @DeleteMapping("/api/v1/cart")
    void clearCart();
}
