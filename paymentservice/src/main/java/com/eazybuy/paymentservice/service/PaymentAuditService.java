package com.eazybuy.paymentservice.service;

import com.eazybuy.paymentservice.entity.Payment;

import java.math.BigDecimal;

public interface PaymentAuditService {

    Payment recordFailedPayment(Long orderId, BigDecimal amount, String txRef);

    Payment recordSuccessfulPayment(Long orderId, BigDecimal amount, String txRef);
}
