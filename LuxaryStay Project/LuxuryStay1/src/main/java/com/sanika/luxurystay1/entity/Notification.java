package com.sanika.luxurystay1.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

@Entity
@Data
@Table(name = "notifications")
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    private String title;

    @Column(length = 1000)
    private String message;

    // BOOKING, PAYMENT, COUPON, CANCELLATION, HOTEL, SYSTEM
    private String type;

    // ROOT CAUSE of "Table 'luxurystay.notifications' doesn't exist": READ is
    // a reserved word in MySQL (used in LOCK TABLES ... READ). Hibernate's
    // ddl-auto=update generated a column literally named `read`, MySQL
    // rejected the CREATE TABLE statement with a syntax error, and Hibernate
    // only logs that as a warning — it doesn't fail startup — so the app
    // came up looking healthy while the whole table silently never got
    // created. Naming the column is_read sidesteps the reserved word
    // entirely (more portable than backtick-escaping "read" everywhere).
    // The JSON API shape is unaffected: Lombok/Jackson still expose this as
    // "read" in responses (boolean getter -> isRead() -> serialized as
    // "read"), so no frontend change is needed.
    @Column(name = "is_read")
    private boolean read = false;

    private LocalDateTime createdAt = LocalDateTime.now();
}
