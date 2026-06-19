package com.eazybuy.orderservice.config;

import com.eazybuy.orderservice.exception.PaymentFailedException;
import feign.Response;
import feign.codec.ErrorDecoder;

public class PaymentErrorDecoder implements ErrorDecoder {

    private final ErrorDecoder defaultDecoder = new ErrorDecoder.Default();

    @Override
    public Exception decode(String methodKey, Response response) {
        if (response.status() == 402) {
            return new PaymentFailedException(
                    "Thanh toán bị từ chối bởi ngân hàng. Vui lòng kiểm tra lại số dư.");
        }
        if (response.status() >= 400) {
            return new PaymentFailedException("Payment service error (status: " + response.status() + ")");
        }
        return defaultDecoder.decode(methodKey, response);
    }
}
