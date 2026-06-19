package com.eazybuy.paymentservice.service.impl;

import com.eazybuy.paymentservice.entity.Payment;
import com.eazybuy.paymentservice.repository.PaymentRepository;
import com.eazybuy.paymentservice.service.PaymentAuditService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentAuditServiceImpl implements PaymentAuditService {

    private final PaymentRepository paymentRepository;

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public Payment recordFailedPayment(Long orderId, BigDecimal amount, String txRef) {
        Payment failed = Payment.builder()
                .orderId(orderId)
                .amount(amount)
                .status(Payment.PaymentStatus.FAILED)
                .transactionReference(txRef)
                .build();
        Payment saved = paymentRepository.save(failed);
        log.info("FAILED payment recorded: txRef={}, orderId={}", txRef, orderId);
        return saved;
    }

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public Payment recordSuccessfulPayment(Long orderId, BigDecimal amount, String txRef) {
        Payment success = Payment.builder()
                .orderId(orderId)
                .amount(amount)
                .status(Payment.PaymentStatus.SUCCESS)
                .transactionReference(txRef)
                .build();
        Payment saved = paymentRepository.save(success);
        log.info("SUCCESS payment recorded: txRef={}, orderId={}", txRef, orderId);
        return saved;
    }
}
