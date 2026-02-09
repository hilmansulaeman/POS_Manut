package com.manut.backend.payload.request;

import com.manut.backend.model.PaymentMethod;
import com.manut.backend.model.PaymentStatus;
import lombok.Data;
import java.math.BigDecimal;
import java.util.List;

@Data
public class TransactionRequest {
    private Integer customerId; // Optional
    private PaymentMethod paymentMethod;
    private PaymentStatus paymentStatus;
    private BigDecimal subtotal;
    private BigDecimal tax;
    private BigDecimal total;
    private BigDecimal discount;
    private BigDecimal cashReceived; // For CASH payments
    private List<CartItemRequest> items;
    private String note;
}
