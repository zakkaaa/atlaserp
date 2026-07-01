package com.atalas.erp.repository;

import com.atalas.erp.model.Account;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface AccountRepository extends JpaRepository<Account, Long> {
    
    @Query("SELECT a FROM Account a WHERE a.tenant.id = :tenantId OR a.tenant.id IS NULL ORDER BY a.code ASC")
    List<Account> findAllByTenantOrGlobal(@Param("tenantId") Long tenantId);

    @Query("SELECT a FROM Account a WHERE (a.tenant.id = :tenantId OR a.tenant.id IS NULL) AND a.classe = :classe ORDER BY a.code ASC")
    List<Account> findByClasseAndTenantOrGlobal(@Param("classe") Integer classe, @Param("tenantId") Long tenantId);

    Optional<Account> findByCodeAndTenantId(String code, Long tenantId);
    
    @Query("SELECT a FROM Account a WHERE a.code = :code AND (a.tenant.id = :tenantId OR a.tenant.id IS NULL)")
    Optional<Account> findByCodeAndTenantOrGlobal(@Param("code") String code, @Param("tenantId") Long tenantId);
}
