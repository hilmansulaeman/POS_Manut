package com.manut.backend.payload.request;

import com.manut.backend.model.ExpenseCategory;
import lombok.Data;
import java.math.BigDecimal;

@Data
public class ExpenseRequest {
    private ExpenseCategory category;
    private BigDecimal amount;
    private String notes;
    private String receiptUrl;
}
