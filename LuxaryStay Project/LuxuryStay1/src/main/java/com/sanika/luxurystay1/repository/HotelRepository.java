package com.sanika.luxurystay1.repository;

import com.sanika.luxurystay1.entity.Hotel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface HotelRepository extends JpaRepository<Hotel, Long> {

    // Search by City (Case Insensitive)
    List<Hotel> findByCityIgnoreCase(String city);

    // Search Available Hotels
    List<Hotel> findByAvailable(boolean available);

    // Search by Minimum Rating
    List<Hotel> findByRatingGreaterThanEqual(Double rating);

    // Search by Maximum Price
    List<Hotel> findByPricePerNightLessThanEqual(Double price);

    // Search by Hotel Name
    List<Hotel> findByHotelNameContainingIgnoreCase(String hotelName);

    List<Hotel> findByOwnerId(Long ownerId);

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("SELECT h FROM Hotel h WHERE h.id = :id")
    java.util.Optional<Hotel> findByIdForUpdate(@org.springframework.data.repository.query.Param("id") Long id);

}