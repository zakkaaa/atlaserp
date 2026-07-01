package com.atalas.erp.repository;

import com.atalas.erp.model.StockMovement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface StockMovementRepository extends JpaRepository<StockMovement, Long> {
    List<StockMovement> findByTenantId(Long tenantId);
    List<StockMovement> findByProductIdAndTenantId(Long productId, Long tenantId);
}
