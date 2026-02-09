package com.manut.backend.payload.request;

import lombok.Data;
import java.math.BigDecimal;
import java.util.List;

@Data
public class CartItemRequest {
    private Integer productId;
    private Integer quantity;
    private BigDecimal price; // Unit price at moment of sale
    private Object modifiers; // Can be a List or Map from JSON
    private String note;
}
