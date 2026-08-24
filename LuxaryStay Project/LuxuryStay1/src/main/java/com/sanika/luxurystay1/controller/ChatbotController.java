package com.sanika.luxurystay1.controller;

import com.sanika.luxurystay1.entity.Hotel;
import com.sanika.luxurystay1.repository.HotelRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

// Rule-based AI assistant: intent-matches the user's message against a small
// FAQ set and, when the message looks like a hotel/city/budget query, pulls
// live matches straight from the hotel catalogue. No external LLM call, so
// it works with zero API keys/cost — swap the answerFaq() branch for a real
// LLM call later if you want free-form conversation.
@RestController
@RequestMapping("/api/chatbot")
@CrossOrigin(origins = "*")
public class ChatbotController {

    @Autowired
    private HotelRepository hotelRepository;

    private static final Map<String, String> FAQ = new LinkedHashMap<>();
    static {
        FAQ.put("cancel", "You can cancel a booking anytime from Dashboard > My Bookings > Cancel. Refunds follow our cancellation policy shown on that page.");
        FAQ.put("payment", "We accept Card, UPI and Net Banking (dummy gateway for demo). Your invoice with GST breakup is downloadable right after payment.");
        FAQ.put("check-in", "Standard check-in is 12:00 PM and check-out is 11:00 AM, unless the hotel page states otherwise.");
        FAQ.put("checkin", "Standard check-in is 12:00 PM and check-out is 11:00 AM, unless the hotel page states otherwise.");
        FAQ.put("wishlist", "Tap the heart icon on any hotel card to save it to your Wishlist — visible under your Dashboard.");
        FAQ.put("refund", "Refunds for cancelled bookings are processed to the original payment method within 5-7 business days.");
        FAQ.put("coupon", "You can apply a coupon code at the Payment step — it validates instantly and shows your discount before you pay.");
        FAQ.put("contact", "You can reach our support team from the Contact page — every message is logged and answered from the Admin panel.");
    }

    @PostMapping("/ask")
    public ResponseEntity<Map<String, Object>> ask(@RequestBody Map<String, String> body) {
        String message = body.getOrDefault("message", "").toLowerCase().trim();
        Map<String, Object> response = new LinkedHashMap<>();

        if (message.isBlank()) {
            response.put("reply", "Hi! Ask me about hotels, prices, cities, bookings, cancellations or payments.");
            response.put("hotels", Collections.emptyList());
            return ResponseEntity.ok(response);
        }

        // 1) FAQ intent match
        for (Map.Entry<String, String> entry : FAQ.entrySet()) {
            if (message.contains(entry.getKey())) {
                response.put("reply", entry.getValue());
                response.put("hotels", Collections.emptyList());
                return ResponseEntity.ok(response);
            }
        }

        // 2) Budget-style query: "under 5000", "below 3000", "less than 4000"
        Double maxBudget = extractBudget(message);

        // 3) City / keyword hotel search
        List<Hotel> allHotels = hotelRepository.findAll();
        List<Hotel> matches = allHotels.stream()
                .filter(Hotel::isApproved)
                .filter(Hotel::isAvailable)
                .filter(h -> maxBudget == null || (h.getPricePerNight() != null && h.getPricePerNight() <= maxBudget))
                .filter(h -> message.contains(h.getCity().toLowerCase())
                        || message.contains(h.getHotelName().toLowerCase())
                        || containsAny(message, "hotel", "stay", "room", "recommend", "suggest", "book"))
                .sorted(Comparator.comparing(Hotel::getRating, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(5)
                .collect(Collectors.toList());

        if (!matches.isEmpty()) {
            response.put("reply", "Here are a few hotels that match what you're looking for:");
            response.put("hotels", matches);
        } else {
            response.put("reply", "I couldn't find a hotel matching that. Try naming a city, or ask about booking, payment, cancellation or coupons.");
            response.put("hotels", Collections.emptyList());
        }

        return ResponseEntity.ok(response);
    }

    private Double extractBudget(String message) {
        try {
            String[] tokens = message.replaceAll("[^0-9 ]", " ").trim().split("\\s+");
            for (String t : tokens) {
                if (t.matches("\\d{3,6}")) {
                    return Double.parseDouble(t);
                }
            }
        } catch (Exception ignored) {}
        return null;
    }

    private boolean containsAny(String message, String... words) {
        for (String w : words) {
            if (message.contains(w)) return true;
        }
        return false;
    }
}
