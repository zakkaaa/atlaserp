package com.atalas.erp.controller;

import com.atalas.erp.config.TenantContext;
import com.atalas.erp.dto.*;
import com.atalas.erp.model.*;
import com.atalas.erp.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/comptabilite")
@RequiredArgsConstructor
@CrossOrigin(origins = "*", maxAge = 3600)
public class AccountingController {

    private final AccountRepository accountRepository;
    private final JournalEntryRepository journalEntryRepository;
    private final TenantRepository tenantRepository;

    @GetMapping("/comptes")
    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPTABLE') or hasRole('FINANCIER') or hasRole('CEO')")
    public ResponseEntity<?> getChartOfAccounts(@RequestParam(required = false) Integer classe) {
        Long tenantId = TenantContext.getCurrentTenant();
        List<Account> accounts;
        if (classe != null) {
            accounts = accountRepository.findByClasseAndTenantOrGlobal(classe, tenantId);
        } else {
            accounts = accountRepository.findAllByTenantOrGlobal(tenantId);
        }

        List<Map<String, Object>> response = accounts.stream().map(a -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", a.getId());
            map.put("code", a.getCode());
            map.put("name", a.getName());
            map.put("classe", a.getClasse());
            map.put("parentCode", a.getParentAccount() != null ? a.getParentAccount().getCode() : null);
            return map;
        }).collect(Collectors.toList());

        return ResponseEntity.ok(response);
    }

    @PostMapping("/ecritures")
    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPTABLE')")
    public ResponseEntity<?> createJournalEntry(@RequestBody JournalEntryRequest request) {
        Long tenantId = TenantContext.getCurrentTenant();
        if (tenantId == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Aucun locataire (tenant) identifié pour la session active."));
        }

        Tenant tenant = tenantRepository.findById(tenantId)
                .orElseThrow(() -> new RuntimeException("Tenant non trouvé"));

        // 1. Validate balanced amounts (Debits = Credits)
        BigDecimal totalDebit = BigDecimal.ZERO;
        BigDecimal totalCredit = BigDecimal.ZERO;
        List<JournalEntryLine> lines = new ArrayList<>();

        JournalEntry entry = JournalEntry.builder()
                .entryDate(request.getEntryDate())
                .reference(request.getReference())
                .description(request.getDescription())
                .journalType(JournalType.valueOf(request.getJournalType().toUpperCase()))
                .tenant(tenant)
                .build();

        for (JournalEntryLineRequest lineReq : request.getLines()) {
            Account account = accountRepository.findByCodeAndTenantOrGlobal(lineReq.getAccountCode(), tenantId)
                    .orElseThrow(() -> new RuntimeException("Compte non trouvé pour le code: " + lineReq.getAccountCode()));

            BigDecimal debit = lineReq.getDebit() != null ? lineReq.getDebit() : BigDecimal.ZERO;
            BigDecimal credit = lineReq.getCredit() != null ? lineReq.getCredit() : BigDecimal.ZERO;

            totalDebit = totalDebit.add(debit);
            totalCredit = totalCredit.add(credit);

            lines.add(JournalEntryLine.builder()
                    .journalEntry(entry)
                    .account(account)
                    .debit(debit)
                    .credit(credit)
                    .label(lineReq.getLabel())
                    .build());
        }

        if (totalDebit.compareTo(totalCredit) != 0) {
            return ResponseEntity.status(422).body(Map.of(
                    "timestamp", new Date(),
                    "status", 422,
                    "error", "VALIDATION_ERROR",
                    "message", "L'écriture comptable n'est pas équilibrée (débit = " + totalDebit + " vs crédit = " + totalCredit + ")."
            ));
        }

        entry.setLines(lines);
        journalEntryRepository.save(entry);

        return ResponseEntity.ok(Map.of("message", "Écriture comptable enregistrée avec succès."));
    }

    @GetMapping("/grand-livre")
    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPTABLE') or hasRole('FINANCIER') or hasRole('CEO')")
    public ResponseEntity<?> getGeneralLedger() {
        Long tenantId = TenantContext.getCurrentTenant();
        List<JournalEntry> entries = journalEntryRepository.findByTenantId(tenantId);

        List<Map<String, Object>> response = new ArrayList<>();
        for (JournalEntry entry : entries) {
            for (JournalEntryLine line : entry.getLines()) {
                Map<String, Object> lineMap = new HashMap<>();
                lineMap.put("date", entry.getEntryDate());
                lineMap.put("reference", entry.getReference());
                lineMap.put("description", entry.getDescription());
                lineMap.put("accountCode", line.getAccount().getCode());
                lineMap.put("accountName", line.getAccount().getName());
                lineMap.put("debit", line.getDebit());
                lineMap.put("credit", line.getCredit());
                lineMap.put("label", line.getLabel());
                response.add(lineMap);
            }
        }
        return ResponseEntity.ok(response);
    }

    @GetMapping("/balance")
    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPTABLE') or hasRole('FINANCIER') or hasRole('CEO')")
    public ResponseEntity<?> getTrialBalance() {
        Long tenantId = TenantContext.getCurrentTenant();
        List<JournalEntry> entries = journalEntryRepository.findByTenantId(tenantId);
        Map<String, Map<String, Object>> balanceMap = new HashMap<>();

        // Fetch all accounts to show correct names
        List<Account> accounts = accountRepository.findAllByTenantOrGlobal(tenantId);
        for (Account a : accounts) {
            Map<String, Object> data = new HashMap<>();
            data.put("code", a.getCode());
            data.put("name", a.getName());
            data.put("debit", BigDecimal.ZERO);
            data.put("credit", BigDecimal.ZERO);
            balanceMap.put(a.getCode(), data);
        }

        for (JournalEntry entry : entries) {
            for (JournalEntryLine line : entry.getLines()) {
                String code = line.getAccount().getCode();
                if (!balanceMap.containsKey(code)) {
                    Map<String, Object> data = new HashMap<>();
                    data.put("code", code);
                    data.put("name", line.getAccount().getName());
                    data.put("debit", BigDecimal.ZERO);
                    data.put("credit", BigDecimal.ZERO);
                    balanceMap.put(code, data);
                }
                Map<String, Object> item = balanceMap.get(code);
                BigDecimal currentDebit = (BigDecimal) item.get("debit");
                BigDecimal currentCredit = (BigDecimal) item.get("credit");
                item.put("debit", currentDebit.add(line.getDebit()));
                item.put("credit", currentCredit.add(line.getCredit()));
            }
        }

        return ResponseEntity.ok(balanceMap.values());
    }
}
