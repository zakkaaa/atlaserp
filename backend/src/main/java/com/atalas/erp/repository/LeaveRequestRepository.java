package com.atalas.erp.repository;

import com.atalas.erp.model.LeaveRequest;
import com.atalas.erp.model.LeaveStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface LeaveRequestRepository extends JpaRepository<LeaveRequest, Long> {
    List<LeaveRequest> findByTenantId(Long tenantId);
    List<LeaveRequest> findByTenantIdAndStatus(Long tenantId, LeaveStatus status);
}
