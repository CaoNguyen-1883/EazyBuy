package com.eazybuy.paymentservice.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class VNPayVerifyResponse {
    private boolean isPaid;
    private Long orderId;
    private String transactionNo;
}
