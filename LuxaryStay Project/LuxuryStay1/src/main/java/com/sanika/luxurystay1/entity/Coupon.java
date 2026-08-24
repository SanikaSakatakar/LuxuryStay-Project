package com.sanika.luxurystay1.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "coupons")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Coupon {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Coupon code is required")
    @Column(nullable = false, unique = true)
    private String code;

    @Column(length = 500)
    private String description;

    // PERCENTAGE or FLAT
    @NotBlank
    private String discountType;

    @NotNull(message = "Discount value is required")
    private Double discountValue;

    private Double minBookingAmount = 0.0;

    private Double maxDiscountAmount;

    private LocalDate validFrom;

    private LocalDate validTill;

    private Integer usageLimit;

    private Integer timesUsed = 0;

    // FLASH_SALE / SEASONAL / GENERAL
    private String offerType = "GENERAL";

    private boolean active = true;
}
