package com.sanika.luxurystay1.service.impl;

import com.sanika.luxurystay1.entity.Booking;
import com.sanika.luxurystay1.entity.Hotel;
import com.sanika.luxurystay1.entity.Wishlist;
import com.sanika.luxurystay1.repository.BookingRepository;
import com.sanika.luxurystay1.repository.HotelRepository;
import com.sanika.luxurystay1.repository.WishlistRepository;
import com.sanika.luxurystay1.service.RecommendationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class RecommendationServiceImpl implements RecommendationService {

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private WishlistRepository wishlistRepository;

    @Autowired
    private HotelRepository hotelRepository;

    @Override
    public List<Hotel> recommendForUser(String userEmail, int limit) {
        List<Booking> pastBookings = bookingRepository.findByUserEmail(userEmail);
        List<Wishlist> wishlist = wishlistRepository.findByUserEmail(userEmail);
        // Same rule as the public hotel listing: a hotel still awaiting
        // admin approval must never be recommended/shown to end users.
        List<Hotel> allHotels = hotelRepository.findAll().stream()
                .filter(Hotel::isApproved)
                .collect(Collectors.toList());

        Set<Long> alreadyBookedHotelIds = pastBookings.stream()
                .filter(b -> b.getHotel() != null)
                .map(b -> b.getHotel().getId())
                .collect(Collectors.toSet());

        // No history at all -> fall back to top-rated available hotels
        if (pastBookings.isEmpty() && wishlist.isEmpty()) {
            return allHotels.stream()
                    .filter(Hotel::isAvailable)
                    .sorted(Comparator.comparing(Hotel::getRating, Comparator.nullsLast(Comparator.reverseOrder())))
                    .limit(limit)
                    .collect(Collectors.toList());
        }

        // Preferred cities: from bookings + wishlist
        Set<String> preferredCities = new HashSet<>();
        pastBookings.forEach(b -> { if (b.getHotel() != null) preferredCities.add(b.getHotel().getCity()); });
        wishlist.forEach(w -> { if (w.getHotel() != null) preferredCities.add(w.getHotel().getCity()); });

        // Inferred budget = average price of previously booked / wishlisted hotels, +20% flex
        List<Double> pricePoints = new ArrayList<>();
        pastBookings.forEach(b -> { if (b.getHotel() != null) pricePoints.add(b.getHotel().getPricePerNight()); });
        wishlist.forEach(w -> { if (w.getHotel() != null) pricePoints.add(w.getHotel().getPricePerNight()); });
        double avgBudget = pricePoints.isEmpty() ? Double.MAX_VALUE
                : pricePoints.stream().mapToDouble(Double::doubleValue).average().orElse(0) * 1.2;

        // Minimum acceptable rating = average rating user has engaged with, minus a little slack
        List<Double> ratingPoints = new ArrayList<>();
        pastBookings.forEach(b -> { if (b.getHotel() != null && b.getHotel().getRating() != null) ratingPoints.add(b.getHotel().getRating()); });
        wishlist.forEach(w -> { if (w.getHotel() != null && w.getHotel().getRating() != null) ratingPoints.add(w.getHotel().getRating()); });
        double minRating = ratingPoints.isEmpty() ? 0
                : Math.max(0, ratingPoints.stream().mapToDouble(Double::doubleValue).average().orElse(0) - 0.5);

        return allHotels.stream()
                .filter(Hotel::isAvailable)
                .filter(h -> !alreadyBookedHotelIds.contains(h.getId()))
                .map(h -> new AbstractMap.SimpleEntry<>(h, score(h, preferredCities, avgBudget, minRating)))
                .sorted((a, b) -> Double.compare(b.getValue(), a.getValue()))
                .limit(limit)
                .map(Map.Entry::getKey)
                .collect(Collectors.toList());
    }

    private double score(Hotel hotel, Set<String> preferredCities, double avgBudget, double minRating) {
        double score = 0;

        if (preferredCities.contains(hotel.getCity())) {
            score += 4; // strongest signal: user has booked/wishlisted this city before
        }

        if (hotel.getPricePerNight() != null && hotel.getPricePerNight() <= avgBudget) {
            score += 2; // fits inferred budget
        }

        if (hotel.getRating() != null) {
            score += hotel.getRating(); // 0-5
            if (hotel.getRating() >= minRating) {
                score += 1;
            }
        }

        return score;
    }
}
