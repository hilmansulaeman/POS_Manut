package com.manut.backend.payload.request;

import lombok.Data;
import java.util.List;

@Data
public class TransactionRefundRequest {
    private Integer transactionId;
    private String reason;
    private List<RefundItem> items;

    @Data
    public static class RefundItem {
        private Integer productId;
        private Integer quantity;
    }
}
