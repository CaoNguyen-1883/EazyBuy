package com.eazybuy.paymentservice.service.impl;

import com.eazybuy.paymentservice.client.OrderServiceClient;
import com.eazybuy.paymentservice.config.VNPayConfig;
import com.eazybuy.paymentservice.dto.*;
import com.eazybuy.paymentservice.entity.Payment;
import com.eazybuy.paymentservice.exception.PaymentDeclinedException;
import com.eazybuy.paymentservice.repository.PaymentRepository;
import com.eazybuy.paymentservice.service.PaymentAuditService;
import com.eazybuy.paymentservice.service.PaymentService;
import com.eazybuy.paymentservice.util.VNPayUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class PaymentServiceImpl implements PaymentService {

    private final PaymentAuditService paymentAuditService;
    private final PaymentRepository paymentRepository;
    private final VNPayConfig vnPayConfig;
    private final OrderServiceClient orderServiceClient;

    @Override
    public PaymentResponse process(PaymentRequest request) {
        log.info("Processing payment: orderId={}, amount={}", request.getOrderId(), request.getAmount());
        String txRef = "TX-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        BigDecimal amount = request.getAmount();
        if (amount.remainder(BigDecimal.ONE).compareTo(new BigDecimal("0.99")) == 0) {
            paymentAuditService.recordFailedPayment(request.getOrderId(), amount, txRef);
            throw new PaymentDeclinedException("Payment declined for amount: " + amount);
        }
        Payment success = paymentAuditService.recordSuccessfulPayment(request.getOrderId(), amount, txRef);
        return PaymentResponse.fromEntity(success);
    }

    @Override
    public VNPayCreateResponse createPaymentUrl(Long orderId, BigDecimal usdAmount) {
        BigDecimal vndAmount = usdAmount.multiply(VNPayConfig.USD_TO_VND_RATE);
        long vndLong = vndAmount.setScale(0, java.math.RoundingMode.HALF_UP).longValue();
        long vnpAmount = vndLong * 100;
        log.info("VNPay conversion: orderId={}, USD={}, VND={}, vnp_Amount={}", orderId, usdAmount, vndLong, vnpAmount);

        Map<String, String> params = new LinkedHashMap<>();
        params.put("vnp_Version", VNPayConfig.VNP_VERSION);
        params.put("vnp_Command", VNPayConfig.VNP_COMMAND);
        params.put("vnp_TmnCode", vnPayConfig.getTmnCode());
        params.put("vnp_CurrCode", VNPayConfig.VNP_CURR_CODE);
        params.put("vnp_Locale", VNPayConfig.VNP_LOCALE);
        params.put("vnp_Amount", String.valueOf(vnpAmount));
        params.put("vnp_CreateDate", VNPayUtils.generateCreateDate());
        params.put("vnp_IpAddr", VNPayConfig.VNP_IP_ADDR);
        params.put("vnp_OrderInfo", "Thanh toan don hang " + orderId);
        params.put("vnp_OrderType", "billpayment");
        params.put("vnp_ReturnUrl", vnPayConfig.getReturnUrl());
        params.put("vnp_TxnRef", String.valueOf(orderId));
        String url = VNPayUtils.buildPaymentUrl(params, vnPayConfig.getHashSecret(), vnPayConfig.getUrl());
        return new VNPayCreateResponse(url, usdAmount, vndLong);
    }

    @Override
    public VNPayVerifyResponse verifyPayment(Map<String, String> params) {
        boolean valid = VNPayUtils.verifySecureHash(new HashMap<>(params), vnPayConfig.getHashSecret());
        String code = params.getOrDefault("vnp_ResponseCode", "99");
        String txnRef = params.get("vnp_TxnRef");
        String txnNo = params.getOrDefault("vnp_TransactionNo", "N/A");
        if (!valid || txnRef == null) return new VNPayVerifyResponse(false, null, null);
        Long orderId = Long.parseLong(txnRef);
        if ("00".equals(code)) {
            paymentRepository.findByOrderId(orderId).ifPresent(p -> {
                p.setTransactionReference(txnNo);
                p.setStatus(Payment.PaymentStatus.SUCCESS);
                paymentRepository.save(p);
            });
            try {
                orderServiceClient.updateStatus(orderId, "CONFIRMED");
                log.info("Order {} status updated to CONFIRMED", orderId);
            } catch (Exception e) {
                log.error("Failed to update order {} status: {}", orderId, e.getMessage());
            }
            return new VNPayVerifyResponse(true, orderId, txnNo);
        }
        return new VNPayVerifyResponse(false, orderId, txnNo);
    }
}
