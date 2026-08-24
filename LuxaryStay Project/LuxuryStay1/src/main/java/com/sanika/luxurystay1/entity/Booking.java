package com.sanika.luxurystay1.entity;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Data
@Table(name = "bookings")
public class Booking {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne
    @JoinColumn(name = "hotel_id")
    private Hotel hotel;

    @ManyToOne
    @JoinColumn(name = "room_type_id")
    private RoomType roomType;

    private LocalDate checkInDate;

    private LocalDate checkOutDate;

    private Double totalPrice;

    private Double discountAmount = 0.0;

    private String couponCode;

    private Integer guests;

    // How many rooms of `roomType` this single booking reserves. Defaults
    // to 1 so every pre-existing booking (created before this field existed)
    // is interpreted exactly as before.
    private Integer numberOfRooms = 1;

    // PENDING, CONFIRMED, CANCELLED, COMPLETED
    private String bookingStatus;

    private LocalDateTime createdAt = LocalDateTime.now();

    private LocalDateTime cancelledAt;

    private String cancellationReason;

    // Hotel owner can accept/reject a booking without touching the existing
    // bookingStatus flow used everywhere else. Defaults to ACCEPTED so every
    // existing booking (and any booking on an admin-managed hotel with no
    // owner) behaves exactly as before.
    private String ownerStatus = "ACCEPTED";

    // ADMIN approval workflow (separate from the payment-driven bookingStatus
    // above). Every new booking starts PENDING and must be explicitly
    // APPROVED or REJECTED by an admin — see BookingController#approveBooking
    // / #rejectBooking. Defaults to PENDING so this is the single source of
    // truth the Admin Dashboard filters/approves/rejects against.
    private String adminStatus = "PENDING";
}
