package com.atalas.erp.dto;

import lombok.Data;
import java.time.LocalDate;
import java.util.List;

@Data
public class JournalEntryRequest {
    private LocalDate entryDate;
    private String reference;
    private String description;
    private String journalType; // VENTE, ACHAT, BANQUE, CAISSE, OD
    private List<JournalEntryLineRequest> lines;
}
