package com.sanika.luxurystay1.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import lombok.*;

@Entity
@Table(name = "hotels")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Hotel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Hotel name is required")
    @Column(nullable = false)
    private String hotelName;

    @NotBlank(message = "City is required")
    @Column(nullable = false)
    private String city;

    @NotBlank(message = "Address is required")
    @Column(nullable = false)
    private String address;

    @NotNull(message = "Price is required")
    private Double pricePerNight;

    @DecimalMin("0.0")
    @DecimalMax("5.0")
    private Double rating;

    @Column(length = 1000)
    private String description;

    private String imageUrl;

    // Gallery: comma separated image urls (same pattern as RoomType.imageUrls
    // and Review.imageUrls). imageUrl remains the single "cover" photo used
    // on hotel cards/listings; imageUrls holds the full gallery shown on the
    // hotel details page. Kept in sync by normalizeImages() below so a
    // caller only needs to set one or the other and both stay consistent.
    @Column(length = 2000)
    private String imageUrls;

    private boolean available;

    private String amenities;

    // For Google Maps embed / nearby places / directions
    private Double latitude;

    private Double longitude;

    // BUDGET / LUXURY / RESORT / VILLA / BEACH / FAMILY / BUSINESS
    private String category = "BUDGET";

    private Integer discountPercent = 0;

    private Integer availableRooms = 10;

    // The owner (Role.OWNER) who manages this hotel. Nullable so existing
    // hotels created before the Owner feature keep working untouched —
    // they're just treated as platform/admin-managed until assigned.
    @ManyToOne
    @JoinColumn(name = "owner_id")
    private User owner;

    // ADMIN must approve a hotel an OWNER adds before it's publicly listed.
    // Hotels created by ADMIN are auto-approved so nothing existing changes.
    private boolean approved = true;

    // Called before every save/update so imageUrl (cover photo) and
    // imageUrls (gallery) never drift out of sync no matter which one the
    // caller (admin form, owner form, seeder, API client) actually set:
    //  - only a gallery was given -> cover photo = first gallery image
    //  - only a cover photo was given -> gallery = that one photo
    // A blank/whitespace-only value is treated the same as "not given".
    public void normalizeImages() {
        boolean hasImageUrl = imageUrl != null && !imageUrl.isBlank();
        boolean hasGallery = imageUrls != null && !imageUrls.isBlank();

        if (!hasImageUrl && hasGallery) {
            String first = imageUrls.split(",")[0].trim();
            if (!first.isEmpty()) {
                imageUrl = first;
            }
        } else if (hasImageUrl && !hasGallery) {
            imageUrls = imageUrl;
        }
    }
}
