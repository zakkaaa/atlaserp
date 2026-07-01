package com.atalas.erp.repository;

import com.atalas.erp.model.JournalEntry;
import com.atalas.erp.model.JournalType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;

@Repository
public interface JournalEntryRepository extends JpaRepository<JournalEntry, Long> {
    List<JournalEntry> findByTenantId(Long tenantId);
    List<JournalEntry> findByTenantIdAndJournalType(Long tenantId, JournalType journalType);
    List<JournalEntry> findByTenantIdAndEntryDateBetween(Long tenantId, LocalDate start, LocalDate end);
}
