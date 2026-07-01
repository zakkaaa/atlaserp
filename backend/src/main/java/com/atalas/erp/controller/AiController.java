package com.atalas.erp.controller;

import com.atalas.erp.config.TenantContext;
import com.atalas.erp.model.*;
import com.atalas.erp.repository.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
@CrossOrigin(origins = "*", maxAge = 3600)
public class AiController {

    private final ProductRepository productRepository;
    private final StockMovementRepository stockMovementRepository;
    private final JournalEntryRepository journalEntryRepository;
    private final RestTemplate restTemplate = new RestTemplate();

    private static final String AI_SERVICE_URL = "http://localhost:8000";

    // 3. OCR Forwarding Endpoint
    @PostMapping(value = "/ocr", consumes = org.springframework.http.MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPTABLE') or hasRole('CEO')")
    public ResponseEntity<?> processOcr(@RequestParam("file") org.springframework.web.multipart.MultipartFile file) {
        try {
            org.springframework.util.LinkedMultiValueMap<String, Object> body = new org.springframework.util.LinkedMultiValueMap<>();
            org.springframework.core.io.ByteArrayResource fileResource = new org.springframework.core.io.ByteArrayResource(file.getBytes()) {
                @Override
                public String getFilename() {
                    return file.getOriginalFilename();
                }
            };
            body.add("file", fileResource);

            org.springframework.http.HttpHeaders headers = new org.springframework.http.HttpHeaders();
            headers.setContentType(org.springframework.http.MediaType.MULTIPART_FORM_DATA);

            org.springframework.http.HttpEntity<org.springframework.util.LinkedMultiValueMap<String, Object>> requestEntity = 
                    new org.springframework.http.HttpEntity<>(body, headers);

            Map<?, ?> response = restTemplate.postForObject(
                    AI_SERVICE_URL + "/api/ai/ocr",
                    requestEntity,
                    Map.class
            );

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("message", "Erreur lors de l'appel du service OCR : " + e.getMessage()));
        }
    }

    // 1. Demand Forecasting
    @GetMapping("/predictions")
    @PreAuthorize("hasRole('ADMIN') or hasRole('GERANT_LOGISTIQUE') or hasRole('CEO')")
    public ResponseEntity<?> getStockPredictions() {
        Long tenantId = TenantContext.getCurrentTenant();
        List<Product> products = productRepository.findByTenantId(tenantId);
        List<Map<String, Object>> predictions = new ArrayList<>();

        // Group last 6 months (January to June 2026)
        LocalDate now = LocalDate.of(2026, 7, 1); // current time context is 2026
        List<String> months = new ArrayList<>();
        for (int i = 6; i >= 1; i--) {
            months.add(now.minusMonths(i).format(DateTimeFormatter.ofPattern("yyyy-MM")));
        }

        for (Product product : products) {
            List<StockMovement> movements = stockMovementRepository.findByProductIdAndTenantId(product.getId(), tenantId);
            
            // Map sales (SORTIE) by month
            Map<String, Double> monthlySalesMap = new HashMap<>();
            for (String month : months) {
                monthlySalesMap.put(month, 0.0);
            }

            for (StockMovement m : movements) {
                if (m.getMovementType() == MovementType.SORTIE) {
                    String mMonth = m.getTimestamp().format(DateTimeFormatter.ofPattern("yyyy-MM"));
                    if (monthlySalesMap.containsKey(mMonth)) {
                        monthlySalesMap.put(mMonth, monthlySalesMap.get(mMonth) + m.getQuantity());
                    }
                }
            }

            // Align sales values
            List<Double> salesList = new ArrayList<>();
            for (String month : months) {
                salesList.add(monthlySalesMap.get(month));
            }

            // Call Python AI Microservice
            try {
                SalesHistoryDto request = new SalesHistoryDto(product.getId().intValue(), salesList);
                ForecastingResponseDto response = restTemplate.postForObject(
                        AI_SERVICE_URL + "/api/ai/forecasting",
                        request,
                        ForecastingResponseDto.class
                );

                if (response != null) {
                    Map<String, Object> predictionMap = new HashMap<>();
                    predictionMap.put("productId", product.getId());
                    predictionMap.put("productName", product.getName());
                    predictionMap.put("sku", product.getSku());
                    predictionMap.put("monthlySalesHistory", salesList);
                    predictionMap.put("predictedDemand", response.getPredicted_demand_next_month());
                    predictionMap.put("reorderPoint", response.getRecommended_reorder_point());
                    predictions.add(predictionMap);
                }
            } catch (Exception e) {
                // If AI microservice is not running, return mock predictions
                Map<String, Object> mockMap = new HashMap<>();
                mockMap.put("productId", product.getId());
                mockMap.put("productName", product.getName());
                mockMap.put("sku", product.getSku());
                mockMap.put("monthlySalesHistory", salesList);
                
                // Fallback smart calculation
                double avg = salesList.stream().mapToDouble(val -> val).average().orElse(0.0);
                mockMap.put("predictedDemand", Math.round(avg * 1.1 * 100.0) / 100.0);
                mockMap.put("reorderPoint", Math.round(avg * 1.35 * 100.0) / 100.0);
                mockMap.put("aiServiceOffline", true);
                predictions.add(mockMap);
            }
        }

        return ResponseEntity.ok(predictions);
    }

    // 2. Tax Estimation
    @GetMapping("/estimations-fiscales")
    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPTABLE') or hasRole('CEO')")
    public ResponseEntity<?> getTaxEstimation() {
        Long tenantId = TenantContext.getCurrentTenant();
        List<JournalEntry> entries = journalEntryRepository.findByTenantId(tenantId);

        // Group balances by account code
        Map<String, double[]> balances = new HashMap<>();
        for (JournalEntry entry : entries) {
            for (JournalEntryLine line : entry.getLines()) {
                String code = line.getAccount().getCode();
                balances.putIfAbsent(code, new double[]{0.0, 0.0});
                balances.get(code)[0] += line.getDebit().doubleValue();
                balances.get(code)[1] += line.getCredit().doubleValue();
            }
        }

        List<LedgerTransactionDto> transactions = balances.entrySet().stream()
                .map(e -> new LedgerTransactionDto(e.getKey(), e.getValue()[0], e.getValue()[1]))
                .collect(Collectors.toList());

        try {
            TaxReportDto response = restTemplate.postForObject(
                    AI_SERVICE_URL + "/api/ai/tax-estimate",
                    transactions,
                    TaxReportDto.class
            );
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            // Fallback estimation calculation in Java
            double revenues = 0.0;
            double expenses = 0.0;
            double tvaCollectee = 0.0;
            double tvaDeductible = 0.0;

            for (LedgerTransactionDto tx : transactions) {
                if (tx.getAccount_code().startsWith("7")) {
                    revenues += (tx.getCredit() - tx.getDebit());
                } else if (tx.getAccount_code().startsWith("6")) {
                    expenses += (tx.getDebit() - tx.getCredit());
                } else if (tx.getAccount_code().startsWith("445")) {
                    tvaCollectee += (tx.getCredit() - tx.getDebit());
                } else if (tx.getAccount_code().startsWith("345")) {
                    tvaDeductible += (tx.getDebit() - tx.getCredit());
                }
            }

            double netProfit = Math.max(0.0, revenues - expenses);
            double isTax = netProfit * 0.10; // basic scaling fallback
            if (netProfit > 300000) {
                isTax = (netProfit * 0.20) - 30000;
            }
            double tvaDue = Math.max(0.0, tvaCollectee - tvaDeductible);

            TaxReportDto mockReport = new TaxReportDto();
            mockReport.setNet_profit(netProfit);
            mockReport.setEstimated_is_tax(Math.max(0.0, isTax));
            mockReport.setEstimated_tva_due(tvaDue);
            mockReport.setDisclaimer("Estimation locale (Service IA hors ligne).");
            return ResponseEntity.ok(mockReport);
        }
    }

    // DTO Classes
    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class SalesHistoryDto {
        private int product_id;
        private List<Double> monthly_sales;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class ForecastingResponseDto {
        private int product_id;
        private double predicted_demand_next_month;
        private double recommended_reorder_point;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class LedgerTransactionDto {
        private String account_code;
        private double debit;
        private double credit;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class TaxReportDto {
        private double net_profit;
        private double estimated_is_tax;
        private double estimated_tva_due;
        private String disclaimer;
    }
}
