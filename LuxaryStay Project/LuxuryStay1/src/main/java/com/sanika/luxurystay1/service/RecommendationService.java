package com.sanika.luxurystay1.service;

import com.sanika.luxurystay1.entity.Hotel;

import java.util.List;

public interface RecommendationService {

    // Rule-based recommendation: scores hotels using the user's booking history,
    // wishlist, inferred budget and rating preference. Falls back to top-rated
    // hotels for a user with no history yet.
    List<Hotel> recommendForUser(String userEmail, int limit);
}
