package com.sanika.luxurystay1.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "room_types")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class RoomType {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "hotel_id", nullable = false)
    private Hotel hotel;

    // Deluxe / Suite / Executive / Family
    @NotBlank(message = "Room type name is required")
    private String typeName;

    @Column(length = 1000)
    private String description;

    @NotNull(message = "Price is required")
    private Double pricePerNight;

    @NotNull(message = "Capacity is required")
    private Integer capacity;

    // Number of rooms of this type available to book
    private Integer totalRooms = 1;

    // comma separated amenity list e.g. "AC,WiFi,TV,Mini Bar"
    private String amenities;

    // comma separated image urls
    @Column(length = 2000)
    private String imageUrls;

    private boolean available = true;
}
