package com.manut.backend.payload.request;

import com.manut.backend.model.StockMovementType;
import lombok.Data;

@Data
public class InventoryAdjustmentRequest {
    private Integer productId;
    private Integer quantityChange; // Positive or Negative
    private StockMovementType type; // ADJUSTMENT, DAMAGE, WASTE
    private String notes;
}
