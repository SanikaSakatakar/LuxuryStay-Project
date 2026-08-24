package com.sanika.luxurystay1.service;

import com.sanika.luxurystay1.entity.Hotel;

import java.util.List;
import java.util.Optional;

public interface HotelService {

    Hotel saveHotel(Hotel hotel);

    List<Hotel> getAllHotels();

    // Unfiltered — includes hotels still pending admin approval. Only ever
    // exposed behind an ADMIN-only endpoint (see HotelController).
    List<Hotel> getAllHotelsForAdmin();

    Optional<Hotel> getHotelById(Long id);

    Hotel updateHotel(Long id, Hotel hotel);

    void deleteHotel(Long id);

    List<Hotel> getHotelsByCity(String city);

    // Smart search across city, hotel name, amenities, keyword, price & rating range
    List<Hotel> smartSearch(String keyword, String city, Double minPrice, Double maxPrice,
                             Double minRating, String amenity);
}
