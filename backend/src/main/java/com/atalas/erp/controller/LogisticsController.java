package com.atalas.erp.controller;

import com.atalas.erp.config.TenantContext;
import com.atalas.erp.model.*;
import com.atalas.erp.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/logistique")
@RequiredArgsConstructor
@CrossOrigin(origins = "*", maxAge = 3600)
@SuppressWarnings("null")
public class LogisticsController {

    private final ProductRepository productRepository;
    private final StockMovementRepository stockMovementRepository;
    private final TenantRepository tenantRepository;

    @GetMapping("/produits")
    @PreAuthorize("hasRole('ADMIN') or hasRole('GERANT_LOGISTIQUE') or hasRole('COMMERCIAL') or hasRole('CEO')")
    public ResponseEntity<?> getProducts() {
        Long tenantId = TenantContext.getCurrentTenant();
        List<Product> products = productRepository.findByTenantId(tenantId);
        
        List<Map<String, Object>> response = products.stream().map(p -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", p.getId());
            map.put("name", p.getName());
            map.put("sku", p.getSku());
            map.put("price", p.getPrice());
            map.put("tvaRate", p.getTvaRate() != null ? p.getTvaRate().getRate() : null);
            map.put("stockLevel", calculateStockLevel(p.getId(), tenantId));
            return map;
        }).collect(Collectors.toList());

        return ResponseEntity.ok(response);
    }

    @PostMapping("/produits")
    @PreAuthorize("hasRole('ADMIN') or hasRole('GERANT_LOGISTIQUE')")
    public ResponseEntity<?> addProduct(@RequestBody Product product) {
        Long tenantId = TenantContext.getCurrentTenant();
        Tenant tenant = tenantRepository.findById(tenantId).orElseThrow();
        product.setTenant(tenant);
        Product saved = productRepository.save(product);
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/mouvements")
    @PreAuthorize("hasRole('ADMIN') or hasRole('GERANT_LOGISTIQUE') or hasRole('CEO')")
    public ResponseEntity<?> getMovements() {
        Long tenantId = TenantContext.getCurrentTenant();
        List<StockMovement> movements = stockMovementRepository.findByTenantId(tenantId);
        List<Map<String, Object>> response = movements.stream().map(m -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", m.getId());
            map.put("productName", m.getProduct().getName());
            map.put("quantity", m.getQuantity());
            map.put("movementType", m.getMovementType());
            map.put("description", m.getDescription());
            map.put("timestamp", m.getTimestamp());
            return map;
        }).collect(Collectors.toList());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/mouvements")
    @PreAuthorize("hasRole('ADMIN') or hasRole('GERANT_LOGISTIQUE')")
    public ResponseEntity<?> createMovement(@RequestParam Long productId, @RequestBody StockMovement movement) {
        Long tenantId = TenantContext.getCurrentTenant();
        Tenant tenant = tenantRepository.findById(tenantId).orElseThrow();
        Product product = productRepository.findById(productId).orElseThrow();
        
        movement.setProduct(product);
        movement.setTenant(tenant);
        movement.setTimestamp(LocalDateTime.now());
        
        StockMovement saved = stockMovementRepository.save(movement);
        return ResponseEntity.ok(saved);
    }

    private double calculateStockLevel(Long productId, Long tenantId) {
        List<StockMovement> movements = stockMovementRepository.findByProductIdAndTenantId(productId, tenantId);
        double stock = 0.0;
        for (StockMovement m : movements) {
            if (m.getMovementType() == MovementType.ENTREE || m.getMovementType() == MovementType.TRANSFERT) {
                stock += m.getQuantity();
            } else if (m.getMovementType() == MovementType.SORTIE) {
                stock -= m.getQuantity();
            } else if (m.getMovementType() == MovementType.AJUSTEMENT) {
                stock = m.getQuantity(); // Set to absolute adjustment quantity
            }
        }
        return stock;
    }
}
