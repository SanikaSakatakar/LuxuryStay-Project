package com.sanika.luxurystay1.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDateTime;

@Entity
@Data
@Table(name = "reviews")
public class Review {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private int rating;

    @Column(length = 2000)
    private String comment;

    @ManyToOne
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne
    @JoinColumn(name = "hotel_id")
    private Hotel hotel;

    // comma separated image urls attached to the review
    @Column(length = 2000)
    private String imageUrls;

    private int likeCount = 0;

    private boolean reported = false;

    // true if the reviewer actually completed a stay at this hotel
    private boolean verifiedStay = false;

    private LocalDateTime createdAt = LocalDateTime.now();
}
