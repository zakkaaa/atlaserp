package com.atalas.erp.config;

import com.atalas.erp.model.*;
import com.atalas.erp.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;

@Component
@RequiredArgsConstructor
public class DatabaseSeeder implements CommandLineRunner {

    private final TenantRepository tenantRepository;
    private final UserRepository userRepository;
    private final AccountRepository accountRepository;
    private final TvaRateRepository tvaRateRepository;
    private final EmployeeRepository employeeRepository;
    private final LeaveRequestRepository leaveRequestRepository;
    private final ProductRepository productRepository;
    private final StockMovementRepository stockMovementRepository;
    private final JournalEntryRepository journalEntryRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) throws Exception {
        seedData();
    }

    @SuppressWarnings("null")
    private void seedData() {
        // 1. Seed Tenant (Find or Create)
        Tenant defaultTenant = tenantRepository.findByName("SME Maroc Sarl")
                .orElseGet(() -> {
                    Tenant t = Tenant.builder()
                            .name("SME Maroc Sarl")
                            .domain("smemaroc.ma")
                            .active(true)
                            .build();
                    return tenantRepository.save(t);
                });

        // 2. Seed Users (Find or Create)
        if (userRepository.findByUsername("admin").isEmpty()) {
            User adminUser = User.builder()
                    .username("admin")
                    .email("admin@smemaroc.ma")
                    .password(passwordEncoder.encode("admin123"))
                    .fullName("Admin Système")
                    .roles(new HashSet<>(Arrays.asList(UserRole.ROLE_ADMIN)))
                    .status(UserStatus.APPROVED)
                    .tenant(defaultTenant)
                    .build();
            userRepository.save(adminUser);
        }

        if (userRepository.findByUsername("comptable").isEmpty()) {
            User comptableUser = User.builder()
                    .username("comptable")
                    .email("comptable@smemaroc.ma")
                    .password(passwordEncoder.encode("comptable123"))
                    .fullName("Comptable Agrée")
                    .roles(new HashSet<>(Arrays.asList(UserRole.ROLE_COMPTABLE)))
                    .status(UserStatus.APPROVED)
                    .tenant(defaultTenant)
                    .build();
            userRepository.save(comptableUser);
        }

        // 3. Seed TVA Rates (as per Loi de Finances 2026 reforms)
        TvaRate tva20 = null;
        if (tvaRateRepository.count() == 0) {
            tva20 = TvaRate.builder()
                    .code("TVA_20")
                    .rate(new BigDecimal("20.00"))
                    .droitADeduction(true)
                    .effectiveFrom(LocalDate.of(2026, 1, 1))
                    .description("Taux normal standard de 20%")
                    .build();
            TvaRate tva10Ded = TvaRate.builder()
                    .code("TVA_10_DED")
                    .rate(new BigDecimal("10.00"))
                    .droitADeduction(true)
                    .effectiveFrom(LocalDate.of(2026, 1, 1))
                    .description("Taux réduit de 10% avec droit à déduction (Hôtellerie, Restauration, Transport)")
                    .build();
            TvaRate tva10SansDed = TvaRate.builder()
                    .code("TVA_10_SANS_DED")
                    .rate(new BigDecimal("10.00"))
                    .droitADeduction(false)
                    .effectiveFrom(LocalDate.of(2026, 1, 1))
                    .description("Taux réduit de 10% sans droit à déduction (Courtiers d'assurance)")
                    .build();
            tvaRateRepository.saveAll(Arrays.asList(tva20, tva10Ded, tva10SansDed));
        } else {
            tva20 = tvaRateRepository.findByCode("TVA_20").orElse(null);
        }

        // 4. Seed Plan Comptable Marocain (CGNC) Classes
        Account cl3421 = null;
        Account cl7111 = null;
        Account cl6111 = null;
        Account cl5141 = null;
        Account cl3455 = null;
        Account cl4411 = null;
        Account cl4455 = null;

        if (accountRepository.count() == 0) {
            Account c1 = Account.builder().code("1").name("Financement permanent").classe(1).build();
            Account c2 = Account.builder().code("2").name("Actif immobilisé").classe(2).build();
            Account c3 = Account.builder().code("3").name("Actif circulant (hors trésorerie)").classe(3).build();
            Account c4 = Account.builder().code("4").name("Passif circulant (hors trésorerie)").classe(4).build();
            Account c5 = Account.builder().code("5").name("Trésorerie").classe(5).build();
            Account c6 = Account.builder().code("6").name("Charges").classe(6).build();
            Account c7 = Account.builder().code("7").name("Produits").classe(7).build();
            Account c8 = Account.builder().code("8").name("Résultats").classe(8).build();

            accountRepository.saveAll(Arrays.asList(c1, c2, c3, c4, c5, c6, c7, c8));

            // Seed some core hierarchical accounts
            Account cl61 = Account.builder().code("61").name("Charges d'exploitation").classe(6).parentAccount(c6).build();
            accountRepository.save(cl61);

            Account cl611 = Account.builder().code("611").name("Achats revendus de marchandises").classe(6).parentAccount(cl61).build();
            accountRepository.save(cl611);

            cl6111 = Account.builder().code("6111").name("Achats de marchandises au Maroc").classe(6).parentAccount(cl611).tenant(defaultTenant).build();
            accountRepository.save(cl6111);

            Account cl71 = Account.builder().code("71").name("Produits d'exploitation").classe(7).parentAccount(c7).build();
            accountRepository.save(cl71);

            Account cl711 = Account.builder().code("711").name("Ventes de marchandises").classe(7).parentAccount(cl71).build();
            accountRepository.save(cl711);

            cl7111 = Account.builder().code("7111").name("Ventes de marchandises au Maroc").classe(7).parentAccount(cl711).tenant(defaultTenant).build();
            accountRepository.save(cl7111);

            Account cl51 = Account.builder().code("51").name("Trésorerie-Actif").classe(5).parentAccount(c5).build();
            accountRepository.save(cl51);

            cl5141 = Account.builder().code("5141").name("Banques (solde débiteur)").classe(5).parentAccount(cl51).tenant(defaultTenant).build();
            accountRepository.save(cl5141);

            Account cl34 = Account.builder().code("34").name("Créances de l'actif circulant").classe(3).parentAccount(c3).build();
            accountRepository.save(cl34);

            cl3421 = Account.builder().code("3421").name("Clients").classe(3).parentAccount(cl34).tenant(defaultTenant).build();
            accountRepository.save(cl3421);

            Account cl345 = Account.builder().code("345").name("État - débiteur").classe(3).parentAccount(cl34).build();
            accountRepository.save(cl345);

            cl3455 = Account.builder().code("3455").name("État - TVA récupérable sur charges").classe(3).parentAccount(cl345).tenant(defaultTenant).build();
            accountRepository.save(cl3455);

            Account cl44 = Account.builder().code("44").name("Dettes du passif circulant").classe(4).parentAccount(c4).build();
            accountRepository.save(cl44);

            cl4411 = Account.builder().code("4411").name("Fournisseurs").classe(4).parentAccount(cl44).tenant(defaultTenant).build();
            accountRepository.save(cl4411);

            Account cl445 = Account.builder().code("445").name("État - créditeur").classe(4).parentAccount(cl44).build();
            accountRepository.save(cl445);

            cl4455 = Account.builder().code("4455").name("État - TVA facturée").classe(4).parentAccount(cl445).tenant(defaultTenant).build();
            accountRepository.save(cl4455);
        } else {
            cl3421 = accountRepository.findByCodeAndTenantOrGlobal("3421", defaultTenant.getId()).orElse(null);
            cl7111 = accountRepository.findByCodeAndTenantOrGlobal("7111", defaultTenant.getId()).orElse(null);
            cl6111 = accountRepository.findByCodeAndTenantOrGlobal("6111", defaultTenant.getId()).orElse(null);
            cl5141 = accountRepository.findByCodeAndTenantOrGlobal("5141", defaultTenant.getId()).orElse(null);
            cl3455 = accountRepository.findByCodeAndTenantOrGlobal("3455", defaultTenant.getId()).orElse(null);
            cl4411 = accountRepository.findByCodeAndTenantOrGlobal("4411", defaultTenant.getId()).orElse(null);
            cl4455 = accountRepository.findByCodeAndTenantOrGlobal("4455", defaultTenant.getId()).orElse(null);
        }

        // 5. Seed Employees
        Employee emp1 = null;
        Employee emp2 = null;
        Employee emp3 = null;
        Employee emp4 = null;
        Employee emp5 = null;

        if (employeeRepository.count() == 0) {
            emp1 = Employee.builder()
                    .firstName("Amine")
                    .lastName("Alami")
                    .email("a.alami@smemaroc.ma")
                    .phone("+212 661 123456")
                    .department("Technique")
                    .salary(new BigDecimal("12000.00"))
                    .cnssNumber("123456789")
                    .cin("AB123456")
                    .hireDate(LocalDate.of(2023, 5, 10))
                    .tenant(defaultTenant)
                    .build();
            emp2 = Employee.builder()
                    .firstName("Sanae")
                    .lastName("Bennani")
                    .email("s.bennani@smemaroc.ma")
                    .phone("+212 662 987654")
                    .department("Ressources Humaines")
                    .salary(new BigDecimal("9500.00"))
                    .cnssNumber("987654321")
                    .cin("CD987654")
                    .hireDate(LocalDate.of(2024, 2, 15))
                    .tenant(defaultTenant)
                    .build();
            emp3 = Employee.builder()
                    .firstName("Yassine")
                    .lastName("Mansouri")
                    .email("y.mansouri@smemaroc.ma")
                    .phone("+212 663 555666")
                    .department("Commercial")
                    .salary(new BigDecimal("8000.00"))
                    .cnssNumber("456789123")
                    .cin("EF456789")
                    .hireDate(LocalDate.of(2025, 1, 3))
                    .tenant(defaultTenant)
                    .build();
            emp4 = Employee.builder()
                    .firstName("Fatima")
                    .lastName("Zahra")
                    .email("f.zahra@smemaroc.ma")
                    .phone("+212 664 111222")
                    .department("Finance")
                    .salary(new BigDecimal("11000.00"))
                    .cnssNumber("112233445")
                    .cin("GH112233")
                    .hireDate(LocalDate.of(2022, 10, 1))
                    .tenant(defaultTenant)
                    .build();
            emp5 = Employee.builder()
                    .firstName("Khalid")
                    .lastName("Saidi")
                    .email("k.saidi@smemaroc.ma")
                    .phone("+212 665 444333")
                    .department("Logistique")
                    .salary(new BigDecimal("7500.00"))
                    .cnssNumber("556677889")
                    .cin("IJ556677")
                    .hireDate(LocalDate.of(2025, 3, 1))
                    .tenant(defaultTenant)
                    .build();
            employeeRepository.saveAll(Arrays.asList(emp1, emp2, emp3, emp4, emp5));
        } else {
            List<Employee> allEmps = employeeRepository.findAll();
            if (allEmps.size() >= 5) {
                emp1 = allEmps.get(0);
                emp2 = allEmps.get(1);
                emp3 = allEmps.get(2);
                emp4 = allEmps.get(3);
                emp5 = allEmps.get(4);
            }
        }

        // 6. Seed Leave Requests
        if (leaveRequestRepository.count() == 0 && emp1 != null && emp2 != null && emp3 != null && emp5 != null) {
            LeaveRequest lr1 = LeaveRequest.builder()
                    .employee(emp1)
                    .startDate(LocalDate.of(2026, 7, 10))
                    .endDate(LocalDate.of(2026, 7, 24))
                    .leaveType(LeaveType.CONGE)
                    .reason("Congé annuel d'été")
                    .status(LeaveStatus.PENDING)
                    .tenant(defaultTenant)
                    .build();
            LeaveRequest lr2 = LeaveRequest.builder()
                    .employee(emp2)
                    .startDate(LocalDate.of(2026, 6, 1))
                    .endDate(LocalDate.of(2026, 6, 3))
                    .leaveType(LeaveType.MALADIE)
                    .reason("Grippe saisonnière")
                    .status(LeaveStatus.APPROVED)
                    .tenant(defaultTenant)
                    .build();
            LeaveRequest lr3 = LeaveRequest.builder()
                    .employee(emp3)
                    .startDate(LocalDate.of(2026, 5, 2))
                    .endDate(LocalDate.of(2026, 5, 9))
                    .leaveType(LeaveType.CONGE)
                    .reason("Vacances de printemps")
                    .status(LeaveStatus.APPROVED)
                    .tenant(defaultTenant)
                    .build();
            LeaveRequest lr4 = LeaveRequest.builder()
                    .employee(emp5)
                    .startDate(LocalDate.of(2026, 8, 1))
                    .endDate(LocalDate.of(2026, 8, 15))
                    .leaveType(LeaveType.SANS_SOLDE)
                    .reason("Projet personnel")
                    .status(LeaveStatus.PENDING)
                    .tenant(defaultTenant)
                    .build();
            leaveRequestRepository.saveAll(Arrays.asList(lr1, lr2, lr3, lr4));
        }

        // 7. Seed Products
        Product prod1 = null;
        Product prod2 = null;
        Product prod3 = null;
        Product prod4 = null;
        Product prod5 = null;

        if (productRepository.count() == 0) {
            prod1 = Product.builder()
                    .name("Ordinateur Portable Pro")
                    .sku("LAP-PRO-001")
                    .price(new BigDecimal("12000.00"))
                    .tvaRate(tva20)
                    .tenant(defaultTenant)
                    .build();
            prod2 = Product.builder()
                    .name("Écran 27 Pouces 4K")
                    .sku("MON-4K-27")
                    .price(new BigDecimal("3500.00"))
                    .tvaRate(tva20)
                    .tenant(defaultTenant)
                    .build();
            prod3 = Product.builder()
                    .name("Bureau Ergonomique")
                    .sku("DESK-ERG-02")
                    .price(new BigDecimal("2500.00"))
                    .tvaRate(tva20)
                    .tenant(defaultTenant)
                    .build();
            prod4 = Product.builder()
                    .name("Clavier Mécanique Sans Fil")
                    .sku("KEY-MECH-05")
                    .price(new BigDecimal("1200.00"))
                    .tvaRate(tva20)
                    .tenant(defaultTenant)
                    .build();
            prod5 = Product.builder()
                    .name("Casque Réduction de Bruit")
                    .sku("HEAD-ANC-09")
                    .price(new BigDecimal("1800.00"))
                    .tvaRate(tva20)
                    .tenant(defaultTenant)
                    .build();
            productRepository.saveAll(Arrays.asList(prod1, prod2, prod3, prod4, prod5));
        } else {
            List<Product> allProds = productRepository.findAll();
            if (allProds.size() >= 5) {
                prod1 = allProds.get(0);
                prod2 = allProds.get(1);
                prod3 = allProds.get(2);
                prod4 = allProds.get(3);
                prod5 = allProds.get(4);
            }
        }

        // 8. Seed Stock Movements (6-month history for AI demand forecasting)
        if (stockMovementRepository.count() == 0 && prod1 != null && prod2 != null) {
            List<StockMovement> movements = new ArrayList<>();
            
            // Month 1: January 2026
            movements.add(new StockMovement(null, prod1, 100.0, MovementType.ENTREE, "Achat stock initial", LocalDateTime.of(2026, 1, 5, 9, 0), defaultTenant));
            movements.add(new StockMovement(null, prod1, 10.0, MovementType.SORTIE, "Ventes mensuelles Janvier", LocalDateTime.of(2026, 1, 28, 17, 0), defaultTenant));
            movements.add(new StockMovement(null, prod2, 200.0, MovementType.ENTREE, "Achat stock initial", LocalDateTime.of(2026, 1, 5, 9, 30), defaultTenant));
            movements.add(new StockMovement(null, prod2, 35.0, MovementType.SORTIE, "Ventes mensuelles Janvier", LocalDateTime.of(2026, 1, 28, 17, 0), defaultTenant));
            
            // Month 2: February 2026
            movements.add(new StockMovement(null, prod1, 12.0, MovementType.SORTIE, "Ventes mensuelles Février", LocalDateTime.of(2026, 2, 25, 17, 0), defaultTenant));
            movements.add(new StockMovement(null, prod2, 40.0, MovementType.SORTIE, "Ventes mensuelles Février", LocalDateTime.of(2026, 2, 25, 17, 0), defaultTenant));
            
            // Month 3: March 2026
            movements.add(new StockMovement(null, prod1, 50.0, MovementType.ENTREE, "Réassort", LocalDateTime.of(2026, 3, 10, 10, 0), defaultTenant));
            movements.add(new StockMovement(null, prod1, 15.0, MovementType.SORTIE, "Ventes mensuelles Mars", LocalDateTime.of(2026, 3, 28, 17, 0), defaultTenant));
            movements.add(new StockMovement(null, prod2, 45.0, MovementType.SORTIE, "Ventes mensuelles Mars", LocalDateTime.of(2026, 3, 28, 17, 0), defaultTenant));
            
            // Month 4: April 2026
            movements.add(new StockMovement(null, prod1, 18.0, MovementType.SORTIE, "Ventes mensuelles Avril", LocalDateTime.of(2026, 4, 28, 17, 0), defaultTenant));
            movements.add(new StockMovement(null, prod2, 50.0, MovementType.SORTIE, "Ventes mensuelles Avril", LocalDateTime.of(2026, 4, 28, 17, 0), defaultTenant));
            
            // Month 5: May 2026
            movements.add(new StockMovement(null, prod1, 22.0, MovementType.SORTIE, "Ventes mensuelles Mai", LocalDateTime.of(2026, 5, 28, 17, 0), defaultTenant));
            movements.add(new StockMovement(null, prod2, 55.0, MovementType.SORTIE, "Ventes mensuelles Mai", LocalDateTime.of(2026, 5, 28, 17, 0), defaultTenant));
            
            // Month 6: June 2026
            movements.add(new StockMovement(null, prod1, 25.0, MovementType.SORTIE, "Ventes mensuelles Juin", LocalDateTime.of(2026, 6, 28, 17, 0), defaultTenant));
            movements.add(new StockMovement(null, prod2, 60.0, MovementType.SORTIE, "Ventes mensuelles Juin", LocalDateTime.of(2026, 6, 28, 17, 0), defaultTenant));
            
            stockMovementRepository.saveAll(movements);
        }

        // 9. Seed Journal Entries (Double Entry Bookkeeping with VAT accounts)
        if (journalEntryRepository.count() == 0 && cl3421 != null && cl7111 != null && cl6111 != null && cl5141 != null && cl3455 != null && cl4411 != null && cl4455 != null) {
            // Entry 1: Large Sale of goods (Vente de marchandises au Maroc) in Jan
            JournalEntry sale1 = JournalEntry.builder()
                    .entryDate(LocalDate.of(2026, 1, 15))
                    .reference("FAC-2026-0001")
                    .description("Ventes de matériel informatique Janvier")
                    .journalType(JournalType.VENTE)
                    .tenant(defaultTenant)
                    .build();
            sale1.setLines(new ArrayList<>(Arrays.asList(
                    new JournalEntryLine(null, sale1, cl3421, new BigDecimal("120000.00"), BigDecimal.ZERO, "Facturation clients globale Janvier"),
                    new JournalEntryLine(null, sale1, cl7111, BigDecimal.ZERO, new BigDecimal("100000.00"), "Ventes HT"),
                    new JournalEntryLine(null, sale1, cl4455, BigDecimal.ZERO, new BigDecimal("20000.00"), "TVA facturée 20%")
            )));
            journalEntryRepository.save(sale1);

            // Entry 2: Large Sale in Mar
            JournalEntry sale2 = JournalEntry.builder()
                    .entryDate(LocalDate.of(2026, 3, 20))
                    .reference("FAC-2026-0002")
                    .description("Ventes de matériel informatique Mars")
                    .journalType(JournalType.VENTE)
                    .tenant(defaultTenant)
                    .build();
            sale2.setLines(new ArrayList<>(Arrays.asList(
                    new JournalEntryLine(null, sale2, cl3421, new BigDecimal("180000.00"), BigDecimal.ZERO, "Facturation clients globale Mars"),
                    new JournalEntryLine(null, sale2, cl7111, BigDecimal.ZERO, new BigDecimal("150000.00"), "Ventes HT"),
                    new JournalEntryLine(null, sale2, cl4455, BigDecimal.ZERO, new BigDecimal("30000.00"), "TVA facturée 20%")
            )));
            journalEntryRepository.save(sale2);

            // Entry 3: Large Purchase in Feb
            JournalEntry purchase1 = JournalEntry.builder()
                    .entryDate(LocalDate.of(2026, 2, 10))
                    .reference("FAC-FOUR-4501")
                    .description("Achat d'équipements et matières premières")
                    .journalType(JournalType.ACHAT)
                    .tenant(defaultTenant)
                    .build();
            purchase1.setLines(new ArrayList<>(Arrays.asList(
                    new JournalEntryLine(null, purchase1, cl6111, new BigDecimal("60000.00"), BigDecimal.ZERO, "Achat marchandises HT"),
                    new JournalEntryLine(null, purchase1, cl3455, new BigDecimal("12000.00"), BigDecimal.ZERO, "TVA récupérable 20%"),
                    new JournalEntryLine(null, purchase1, cl4411, BigDecimal.ZERO, new BigDecimal("72000.00"), "Facture fournisseur #4501")
            )));
            journalEntryRepository.save(purchase1);

            // Entry 4: Large Purchase in Apr
            JournalEntry purchase2 = JournalEntry.builder()
                    .entryDate(LocalDate.of(2026, 4, 18))
                    .reference("FAC-FOUR-4822")
                    .description("Prestation sous-traitance et hébergement cloud")
                    .journalType(JournalType.ACHAT)
                    .tenant(defaultTenant)
                    .build();
            purchase2.setLines(new ArrayList<>(Arrays.asList(
                    new JournalEntryLine(null, purchase2, cl6111, new BigDecimal("40000.00"), BigDecimal.ZERO, "Services HT"),
                    new JournalEntryLine(null, purchase2, cl3455, new BigDecimal("8000.00"), BigDecimal.ZERO, "TVA récupérable 20%"),
                    new JournalEntryLine(null, purchase2, cl4411, BigDecimal.ZERO, new BigDecimal("48000.00"), "Facture fournisseur #4822")
            )));
            journalEntryRepository.save(purchase2);

            // Entry 5: Bank settlement
            JournalEntry bank1 = JournalEntry.builder()
                    .entryDate(LocalDate.of(2026, 5, 5))
                    .reference("VIR-50012")
                    .description("Règlement facture fournisseur #4501")
                    .journalType(JournalType.BANQUE)
                    .tenant(defaultTenant)
                    .build();
            bank1.setLines(new ArrayList<>(Arrays.asList(
                    new JournalEntryLine(null, bank1, cl4411, new BigDecimal("72000.00"), BigDecimal.ZERO, "Paiement fournisseur"),
                    new JournalEntryLine(null, bank1, cl5141, BigDecimal.ZERO, new BigDecimal("72000.00"), "Débit banque")
            )));
            journalEntryRepository.save(bank1);
        }
    }
}

