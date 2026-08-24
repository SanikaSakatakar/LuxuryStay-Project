package com.sanika.luxurystay1.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

@Entity
@Data
@Table(name = "payments")
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Double amount;

    private String paymentMethod;

    private String paymentStatus;

    private LocalDateTime paymentDate;

    @OneToOne
    @JoinColumn(name = "booking_id")
    private Booking booking;

    // ---- Razorpay ----
    private String razorpayOrderId;

    private String razorpayPaymentId;

    private String razorpaySignature;

    // NONE, INITIATED, PROCESSED, FAILED
    private String refundStatus = "NONE";

    private String refundId;

    private Double refundAmount;
}
