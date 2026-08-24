package com.sanika.luxurystay1.service;

import com.sanika.luxurystay1.entity.Review;

import java.util.List;
import java.util.Optional;

public interface ReviewService {

    Review saveReview(Review review);

    List<Review> getAllReviews();

    Optional<Review> getReviewById(Long id);

    List<Review> getReviewsByHotelId(Long hotelId);

    List<Review> getReviewsByUserEmail(String email);

    Review updateReview(Long id, Review review);

    void deleteReview(Long id);

    Review likeReview(Long id);

    Review reportReview(Long id);

    List<Review> getReportedReviews();
}
