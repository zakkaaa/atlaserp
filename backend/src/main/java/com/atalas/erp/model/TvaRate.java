package com.atalas.erp.model;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "tva_rates")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TvaRate {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String code; // e.g. "TVA_20", "TVA_10_DED"

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal rate; // e.g. 20.00, 10.00

    @Builder.Default
    @Column(name = "droit_a_deduction", nullable = false)
    private boolean droitADeduction = true;

    @Column(name = "effective_from", nullable = false)
    private LocalDate effectiveFrom;

    @Column(name = "effective_to")
    private LocalDate effectiveTo;

    private String description;
}
