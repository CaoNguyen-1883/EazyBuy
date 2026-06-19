package com.eazybuy.paymentservice.controller;

import com.eazybuy.paymentservice.dto.*;
import com.eazybuy.paymentservice.service.PaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping
    public ResponseEntity<PaymentResponse> processPayment(@Valid @RequestBody PaymentRequest request) {
        PaymentResponse response = paymentService.process(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/create")
    public ResponseEntity<VNPayCreateResponse> createPaymentUrl(
            @RequestParam Long orderId,
            @RequestParam BigDecimal amount) {
        return ResponseEntity.ok(paymentService.createPaymentUrl(orderId, amount));
    }

    @GetMapping("/verify")
    public ResponseEntity<VNPayVerifyResponse> verifyPayment(@RequestParam Map<String, String> params) {
        return ResponseEntity.ok(paymentService.verifyPayment(params));
    }
}
