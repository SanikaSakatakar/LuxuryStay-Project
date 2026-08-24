package com.sanika.luxurystay1.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class HotelDTO {

    private Long id;

    private String hotelName;

    private String city;

    private String address;

    private Double pricePerNight;

    private Double rating;

    private String description;

    private String imageUrl;

    private boolean available;

    private String amenities;
}