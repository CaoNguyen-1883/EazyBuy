package com.eazybuy.paymentservice.config;

import jakarta.annotation.PostConstruct;
import lombok.Getter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

import java.math.BigDecimal;

@Configuration
@Getter
@Slf4j
public class VNPayConfig {

    @Value("${vnpay.url:https://sandbox.vnpayment.vn/paymentv2/vpcpay.html}")
    private String url;

    @Value("${vnpay.tmn-code:VNI7PPK6}")
    private String tmnCode;

    @Value("${vnpay.hash-secret}")
    private String hashSecret;

    @Value("${vnpay.return-url:http://localhost:3000/payment/callback}")
    private String returnUrl;

    public static final String VNP_VERSION = "2.1.0";
    public static final String VNP_COMMAND = "pay";
    public static final String VNP_CURR_CODE = "VND";
    public static final String VNP_LOCALE = "vn";
    public static final String VNP_IP_ADDR = "127.0.0.1";
    public static final BigDecimal USD_TO_VND_RATE = new BigDecimal("25500");

    @PostConstruct
    void logConfig() {
        log.info("VNPay config loaded: tmnCode={}, url={}", tmnCode, url);
    }
}
