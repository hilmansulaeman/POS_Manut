package com.manut.backend.payload.request;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class ShiftEndRequest {
    private BigDecimal finalCash;
    private String notes;
}
