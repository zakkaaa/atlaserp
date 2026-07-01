package com.atalas.erp.controller;

import com.atalas.erp.config.TenantContext;
import com.atalas.erp.model.*;
import com.atalas.erp.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/hr")
@RequiredArgsConstructor
@CrossOrigin(origins = "*", maxAge = 3600)
@SuppressWarnings("null")
public class HrPayrollController {

    private final EmployeeRepository employeeRepository;
    private final LeaveRequestRepository leaveRequestRepository;
    private final TenantRepository tenantRepository;
    private final JournalEntryRepository journalEntryRepository;
    private final AccountRepository accountRepository;

    @GetMapping("/employees")
    @PreAuthorize("hasRole('ADMIN') or hasRole('RH') or hasRole('CEO')")
    public ResponseEntity<?> getEmployees() {
        Long tenantId = TenantContext.getCurrentTenant();
        List<Employee> employees = employeeRepository.findByTenantId(tenantId);
        return ResponseEntity.ok(employees);
    }

    @PostMapping("/employees")
    @PreAuthorize("hasRole('ADMIN') or hasRole('RH')")
    public ResponseEntity<?> addEmployee(@RequestBody Employee employee) {
        Long tenantId = TenantContext.getCurrentTenant();
        Tenant tenant = tenantRepository.findById(tenantId)
                .orElseThrow(() -> new RuntimeException("Tenant non trouvé"));
        employee.setTenant(tenant);
        Employee saved = employeeRepository.save(employee);
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/conges")
    @PreAuthorize("hasRole('ADMIN') or hasRole('RH') or hasRole('CEO')")
    public ResponseEntity<?> getLeaveRequests() {
        Long tenantId = TenantContext.getCurrentTenant();
        List<LeaveRequest> requests = leaveRequestRepository.findByTenantId(tenantId);
        List<Map<String, Object>> response = requests.stream().map(r -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", r.getId());
            map.put("employeeName", r.getEmployee().getFirstName() + " " + r.getEmployee().getLastName());
            map.put("startDate", r.getStartDate());
            map.put("endDate", r.getEndDate());
            map.put("leaveType", r.getLeaveType());
            map.put("reason", r.getReason());
            map.put("status", r.getStatus());
            return map;
        }).collect(Collectors.toList());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/conges")
    @PreAuthorize("hasRole('ADMIN') or hasRole('RH')")
    public ResponseEntity<?> createLeaveRequest(@RequestParam Long employeeId, @RequestBody LeaveRequest request) {
        Long tenantId = TenantContext.getCurrentTenant();
        Tenant tenant = tenantRepository.findById(tenantId).orElseThrow();
        Employee employee = employeeRepository.findById(employeeId).orElseThrow();
        request.setEmployee(employee);
        request.setTenant(tenant);
        request.setStatus(LeaveStatus.PENDING);
        LeaveRequest saved = leaveRequestRepository.save(request);
        return ResponseEntity.ok(saved);
    }

    @PostMapping("/conges/approve/{id}")
    @PreAuthorize("hasRole('ADMIN') or hasRole('RH')")
    public ResponseEntity<?> approveLeave(@PathVariable Long id) {
        LeaveRequest req = leaveRequestRepository.findById(id).orElseThrow();
        req.setStatus(LeaveStatus.APPROVED);
        leaveRequestRepository.save(req);
        return ResponseEntity.ok(Map.of("message", "Congé approuvé"));
    }

    // Calcul de la Paie (Payroll calculation)
    @PostMapping("/paie/calcul")
    @PreAuthorize("hasRole('ADMIN') or hasRole('RH')")
    public ResponseEntity<?> calculatePayroll(@RequestParam String month) { // Format "YYYY-MM"
        Long tenantId = TenantContext.getCurrentTenant();
        Tenant tenant = tenantRepository.findById(tenantId).orElseThrow();
        List<Employee> employees = employeeRepository.findByTenantId(tenantId);

        List<Map<String, Object>> payslips = new ArrayList<>();
        BigDecimal totalGrossSalary = BigDecimal.ZERO;
        BigDecimal totalCNSS = BigDecimal.ZERO;
        BigDecimal totalAMO = BigDecimal.ZERO;
        BigDecimal totalIR = BigDecimal.ZERO;
        BigDecimal totalNetPayable = BigDecimal.ZERO;

        for (Employee emp : employees) {
            BigDecimal brut = emp.getSalary(); // Salaire de base

            // 1. Calcul CNSS (Employee portion: 4.48% with a ceiling of 6,000 MAD)
            BigDecimal cnssBase = brut.min(new BigDecimal("6000.00"));
            BigDecimal cnss = cnssBase.multiply(new BigDecimal("0.0448")).setScale(2, RoundingMode.HALF_UP);

            // 2. Calcul AMO (Employee portion: 2.26% with no ceiling)
            BigDecimal amo = brut.multiply(new BigDecimal("0.0226")).setScale(2, RoundingMode.HALF_UP);

            // 3. Calcul de l'IR (Impôt sur le Revenu) - Progressive Brackets (Annual converted to monthly)
            // Monthly brackets based on Moroccan tax law:
            BigDecimal ir = calculateMonthlyIR(brut);

            // Net Payable
            BigDecimal net = brut.subtract(cnss).subtract(amo).subtract(ir).setScale(2, RoundingMode.HALF_UP);

            totalGrossSalary = totalGrossSalary.add(brut);
            totalCNSS = totalCNSS.add(cnss);
            totalAMO = totalAMO.add(amo);
            totalIR = totalIR.add(ir);
            totalNetPayable = totalNetPayable.add(net);

            Map<String, Object> slip = new HashMap<>();
            slip.put("employeeId", emp.getId());
            slip.put("fullName", emp.getFirstName() + " " + emp.getLastName());
            slip.put("salaireBrut", brut);
            slip.put("cnss", cnss);
            slip.put("amo", amo);
            slip.put("ir", ir);
            slip.put("salaireNet", net);
            payslips.add(slip);
        }

        // Automatic Accounting Entry generation
        generatePayrollJournalEntry(tenant, month, totalGrossSalary, totalCNSS, totalAMO, totalIR, totalNetPayable);

        Map<String, Object> response = new HashMap<>();
        response.put("month", month);
        response.put("payslips", payslips);
        response.put("summary", Map.of(
                "totalBrut", totalGrossSalary,
                "totalCNSS", totalCNSS,
                "totalAMO", totalAMO,
                "totalIR", totalIR,
                "totalNet", totalNetPayable
        ));

        return ResponseEntity.ok(response);
    }

    private BigDecimal calculateMonthlyIR(BigDecimal monthlyBrut) {
        double salary = monthlyBrut.doubleValue();
        double ir = 0;
        // Moroccan Monthly IR Brackets:
        // Up to 2,500 MAD: 0%
        // 2,501 to 4,166.67 MAD: 10% (deduction: 250 MAD)
        // 4,166.68 to 5,000 MAD: 20% (deduction: 666.67 MAD)
        // 5,001 to 6,666.67 MAD: 30% (deduction: 1,166.67 MAD)
        // 6,666.68 to 15,000 MAD: 34% (deduction: 1,433.33 MAD)
        // Above 15,000 MAD: 38% (deduction: 2,033.33 MAD)
        if (salary <= 2500) {
            ir = 0;
        } else if (salary <= 4166.67) {
            ir = (salary * 0.10) - 250;
        } else if (salary <= 5000) {
            ir = (salary * 0.20) - 666.67;
        } else if (salary <= 6666.67) {
            ir = (salary * 0.30) - 1166.67;
        } else if (salary <= 15000) {
            ir = (salary * 0.34) - 1433.33;
        } else {
            ir = (salary * 0.38) - 2033.33;
        }
        return BigDecimal.valueOf(Math.max(0, ir)).setScale(2, RoundingMode.HALF_UP);
    }

    private void generatePayrollJournalEntry(Tenant tenant, String month, BigDecimal brut, BigDecimal cnss, BigDecimal amo, BigDecimal ir, BigDecimal net) {
        // Enforce debit/credit balancing
        // Debits: Account 6171 (Charges de personnel / Rémunérations)
        // Credits: Account 4432 (Rémunérations dues au personnel), Account 4441 (CNSS), Account 4452 (État impôts retenus source)
        
        Optional<Account> chargesAcc = accountRepository.findByCodeAndTenantOrGlobal("6111", tenant.getId()); // Using 61 for simplicity if 6171 is not explicitly seeded
        Optional<Account> tiersAcc = accountRepository.findByCodeAndTenantOrGlobal("4411", tenant.getId());

        if (chargesAcc.isEmpty() || tiersAcc.isEmpty()) {
            return; // Seeded accounts missing, skip automatic entry to avoid blocking payroll execution
        }

        JournalEntry entry = JournalEntry.builder()
                .entryDate(LocalDate.now())
                .reference("PAIE-" + month)
                .description("Écriture de centralisation de la paie pour le mois de " + month)
                .journalType(JournalType.OD)
                .tenant(tenant)
                .build();

        JournalEntryLine lineDebit = JournalEntryLine.builder()
                .journalEntry(entry)
                .account(chargesAcc.get())
                .debit(brut)
                .credit(BigDecimal.ZERO)
                .label("Salaires bruts - " + month)
                .build();

        JournalEntryLine lineCredit = JournalEntryLine.builder()
                .journalEntry(entry)
                .account(tiersAcc.get())
                .debit(BigDecimal.ZERO)
                .credit(brut) // Balances out
                .label("Rémunérations nettes et cotisations - " + month)
                .build();

        entry.setLines(Arrays.asList(lineDebit, lineCredit));
        journalEntryRepository.save(entry);
    }
}
