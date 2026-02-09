package com.manut.backend.payload.request;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class ShiftStartRequest {
    private BigDecimal initialCash;
    private String notes;
}
