package com.atalas.erp.repository;

import com.atalas.erp.model.TvaRate;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface TvaRateRepository extends JpaRepository<TvaRate, Long> {
    
    @Query("SELECT t FROM TvaRate t WHERE t.code = :code AND t.effectiveFrom <= :date AND (t.effectiveTo IS NULL OR t.effectiveTo >= :date)")
    Optional<TvaRate> findActiveRateByCodeAndDate(@Param("code") String code, @Param("date") LocalDate date);

    Optional<TvaRate> findByCode(String code);

    @Query("SELECT t FROM TvaRate t WHERE t.effectiveFrom <= :date AND (t.effectiveTo IS NULL OR t.effectiveTo >= :date)")
    List<TvaRate> findAllActiveRatesByDate(@Param("date") LocalDate date);
}
