package com.atalas.erp.dto;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class JournalEntryLineRequest {
    private String accountCode;
    private BigDecimal debit;
    private BigDecimal credit;
    private String label;
}
