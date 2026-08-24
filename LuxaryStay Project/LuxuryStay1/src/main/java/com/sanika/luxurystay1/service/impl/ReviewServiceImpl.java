package com.sanika.luxurystay1.service.impl;

import com.sanika.luxurystay1.entity.Review;
import com.sanika.luxurystay1.exception.ResourceNotFoundException;
import com.sanika.luxurystay1.repository.ReviewRepository;
import com.sanika.luxurystay1.service.ReviewService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class ReviewServiceImpl implements ReviewService {

    @Autowired
    private ReviewRepository reviewRepository;

    @Override
    public Review saveReview(Review review) {
        return reviewRepository.save(review);
    }

    @Override
    public List<Review> getAllReviews() {
        return reviewRepository.findAll();
    }

    @Override
    public Optional<Review> getReviewById(Long id) {
        return reviewRepository.findById(id);
    }

    @Override
    public List<Review> getReviewsByHotelId(Long hotelId) {
        return reviewRepository.findByHotelId(hotelId);
    }

    @Override
    public List<Review> getReviewsByUserEmail(String email) {
        return reviewRepository.findByUserEmail(email);
    }

    @Override
    public Review updateReview(Long id, Review review) {
        Review existing = reviewRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Review not found with id: " + id));

        existing.setRating(review.getRating());
        existing.setComment(review.getComment());
        if (review.getImageUrls() != null) {
            existing.setImageUrls(review.getImageUrls());
        }

        return reviewRepository.save(existing);
    }

    @Override
    public void deleteReview(Long id) {
        if (!reviewRepository.existsById(id)) {
            throw new ResourceNotFoundException("Review not found with id: " + id);
        }
        reviewRepository.deleteById(id);
    }

    @Override
    public Review likeReview(Long id) {
        Review existing = reviewRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Review not found with id: " + id));
        existing.setLikeCount(existing.getLikeCount() + 1);
        return reviewRepository.save(existing);
    }

    @Override
    public Review reportReview(Long id) {
        Review existing = reviewRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Review not found with id: " + id));
        existing.setReported(true);
        return reviewRepository.save(existing);
    }

    @Override
    public List<Review> getReportedReviews() {
        return reviewRepository.findByReportedTrue();
    }
}
