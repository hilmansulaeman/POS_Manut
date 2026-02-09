package com.manut.backend.payload.request;

import lombok.Data;
import java.util.List;
import java.math.BigDecimal;

@Data
public class InventoryRestockRequest {
    private List<RestockItem> items;

    @Data
    public static class RestockItem {
        private Integer productId;
        private Integer quantity;
        private BigDecimal costPrice;
        private Integer supplierId;
        private String notes;
    }
}
