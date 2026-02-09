package com.manut.backend.payload.request;

import com.manut.backend.model.DiscountType;
import com.manut.backend.model.PromotionType;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class PromotionRequest {
    private String name;
    private String code;
    private PromotionType type;
    private String description;
    private BigDecimal minPurchase;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private BigDecimal discountValue;
    private DiscountType discountType;
    private BigDecimal maxDiscount;
    private Integer buyQuantity;
    private Integer getQuantity;
}
