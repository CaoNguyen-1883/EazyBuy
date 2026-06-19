package com.eazybuy.orderservice.client;

import com.eazybuy.orderservice.config.PaymentFeignConfig;
import com.eazybuy.orderservice.dto.PaymentRequest;
import com.eazybuy.orderservice.dto.PaymentResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(name = "payment-service", configuration = PaymentFeignConfig.class)
public interface PaymentServiceClient {

    @PostMapping("/api/v1/payments")
    PaymentResponse processPayment(@RequestBody PaymentRequest request);
}
