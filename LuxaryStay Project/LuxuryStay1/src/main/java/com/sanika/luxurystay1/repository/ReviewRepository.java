package com.sanika.luxurystay1.repository;

import com.sanika.luxurystay1.entity.Review;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ReviewRepository extends JpaRepository<Review, Long> {

    List<Review> findByHotelId(Long hotelId);

    List<Review> findByUserEmail(String email);

    List<Review> findByReportedTrue();
}
