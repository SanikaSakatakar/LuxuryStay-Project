package com.sanika.luxurystay1.repository;

import com.sanika.luxurystay1.entity.Wishlist;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface WishlistRepository extends JpaRepository<Wishlist, Long> {

    List<Wishlist> findByUserEmail(String email);

    Optional<Wishlist> findByUserEmailAndHotelId(String email, Long hotelId);

    boolean existsByUserEmailAndHotelId(String email, Long hotelId);
}
