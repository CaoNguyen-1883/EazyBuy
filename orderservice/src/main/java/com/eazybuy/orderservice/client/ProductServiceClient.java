package com.eazybuy.orderservice.client;

import com.eazybuy.orderservice.config.FeignConfig;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.Map;

@FeignClient(name = "product-service", configuration = FeignConfig.class)
public interface ProductServiceClient {

    @GetMapping("/api/v1/products/{id}")
    Map<String, Object> getProduct(@PathVariable Long id);

    @PutMapping("/api/v1/products/{id}/decrement-stock")
    void decrementStock(@PathVariable Long id, @RequestParam("qty") int qty);

    @PutMapping("/api/v1/products/{id}/restore-stock")
    void restoreStock(@PathVariable Long id, @RequestParam("qty") int qty);
}
