package com.atalas.erp.repository;

import com.atalas.erp.model.User;
import com.atalas.erp.model.UserStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);
    Optional<User> findByEmail(String email);
    List<User> findByTenantId(Long tenantId);
    List<User> findByStatus(UserStatus status);
}
