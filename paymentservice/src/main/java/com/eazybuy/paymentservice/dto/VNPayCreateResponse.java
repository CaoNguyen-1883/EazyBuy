package com.eazybuy.paymentservice.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class VNPayCreateResponse {
    private String paymentUrl;
    private BigDecimal usdAmount;
    private long vndAmount;
}
