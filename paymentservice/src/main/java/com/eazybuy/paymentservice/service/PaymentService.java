package com.eazybuy.paymentservice.service;

import com.eazybuy.paymentservice.dto.PaymentRequest;
import com.eazybuy.paymentservice.dto.PaymentResponse;
import com.eazybuy.paymentservice.dto.VNPayCreateResponse;
import com.eazybuy.paymentservice.dto.VNPayVerifyResponse;

import java.math.BigDecimal;
import java.util.Map;

public interface PaymentService {

    PaymentResponse process(PaymentRequest request);

    VNPayCreateResponse createPaymentUrl(Long orderId, BigDecimal usdAmount);

    VNPayVerifyResponse verifyPayment(Map<String, String> params);
}
