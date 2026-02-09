package com.manut.backend.payload.request;

import lombok.Data;
import java.math.BigDecimal;
import java.util.List;

@Data
public class ProductRequest {
    private String sku;
    private String name;
    private String description;
    private BigDecimal price;
    private String imageUrl;
    private Integer categoryId;
    private Boolean isActive;
    private Integer initialStock;
    private List<ModifierGroupRequest> modifierGroups;

    @Data
    public static class ModifierGroupRequest {
        private String name;
        private Integer minSelect;
        private Integer maxSelect;
        private List<ModifierOptionRequest> options;
    }

    @Data
    public static class ModifierOptionRequest {
        private String name;
        private BigDecimal price;
    }
}
