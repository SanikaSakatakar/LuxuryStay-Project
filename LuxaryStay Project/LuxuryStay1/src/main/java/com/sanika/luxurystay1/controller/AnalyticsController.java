package com.sanika.luxurystay1.controller;

import com.sanika.luxurystay1.repository.BookingRepository;
import com.sanika.luxurystay1.repository.HotelRepository;
import com.sanika.luxurystay1.repository.ReviewRepository;
import com.sanika.luxurystay1.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.*;

// Admin-only analytics endpoints used by the Admin Dashboard charts.
@RestController
@RequestMapping("/api/admin/analytics")
@CrossOrigin(origins = "*")
@PreAuthorize("hasRole('ADMIN')")
public class AnalyticsController {

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private HotelRepository hotelRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ReviewRepository reviewRepository;

    @GetMapping("/summary")
    public ResponseEntity<Map<String, Object>> getSummary() {
        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalHotels", hotelRepository.count());
        summary.put("totalUsers", userRepository.count());
        summary.put("totalBookings", bookingRepository.count());
        summary.put("cancelledBookings", bookingRepository.countCancelledBookings());
        summary.put("totalReviews", reviewRepository.count());

        long pendingBookings = bookingRepository.findAll().stream()
                .filter(b -> "PENDING".equals(b.getBookingStatus()))
                .count();
        summary.put("pendingBookings", pendingBookings);

        // Admin-approval-workflow counts (distinct from the payment-driven
        // bookingStatus above) — power the Admin Dashboard overview cards.
        summary.put("pendingApproval", bookingRepository.countPendingAdminApproval());
        summary.put("approvedBookings", bookingRepository.countApprovedByAdmin());
        summary.put("rejectedBookings", bookingRepository.countRejectedByAdmin());

        long activeUsers = userRepository.findAll().stream().filter(u -> !u.isBlocked()).count();
        summary.put("activeUsers", activeUsers);
        summary.put("blockedUsers", userRepository.count() - activeUsers);

        double totalRevenue = bookingRepository.findAll().stream()
                .filter(b -> !"CANCELLED".equals(b.getBookingStatus()))
                .mapToDouble(b -> b.getTotalPrice() != null ? b.getTotalPrice() : 0.0)
                .sum();
        summary.put("totalRevenue", totalRevenue);

        long occupied = bookingRepository.findAll().stream()
                .filter(b -> "CONFIRMED".equals(b.getBookingStatus()) || "MODIFIED".equals(b.getBookingStatus()))
                .count();
        long totalHotels = hotelRepository.count();
        double occupancyRate = totalHotels == 0 ? 0 : (occupied * 100.0 / Math.max(totalHotels, 1));
        summary.put("occupancyRate", Math.min(occupancyRate, 100.0));

        return ResponseEntity.ok(summary);
    }

    @GetMapping("/revenue/monthly")
    public ResponseEntity<List<Map<String, Object>>> getMonthlyRevenue() {
        List<Object[]> rows = bookingRepository.getMonthlyRevenue();
        List<Map<String, Object>> result = new ArrayList<>();
        for (Object[] row : rows) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("month", row[0]);
            m.put("revenue", row[1]);
            result.add(m);
        }
        return ResponseEntity.ok(result);
    }

    @GetMapping("/revenue/yearly")
    public ResponseEntity<List<Map<String, Object>>> getYearlyRevenue() {
        List<Object[]> rows = bookingRepository.getYearlyRevenue();
        List<Map<String, Object>> result = new ArrayList<>();
        for (Object[] row : rows) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("year", row[0]);
            m.put("revenue", row[1]);
            result.add(m);
        }
        return ResponseEntity.ok(result);
    }

    @GetMapping("/hotels/most-booked")
    public ResponseEntity<List<Map<String, Object>>> getMostBooked() {
        return ResponseEntity.ok(toHotelCountList(bookingRepository.getMostBookedHotels()));
    }

    @GetMapping("/hotels/least-booked")
    public ResponseEntity<List<Map<String, Object>>> getLeastBooked() {
        return ResponseEntity.ok(toHotelCountList(bookingRepository.getLeastBookedHotels()));
    }

    @GetMapping("/bookings/recent")
    public ResponseEntity<?> getRecentBookings() {
        return ResponseEntity.ok(bookingRepository.findTop10ByOrderByCreatedAtDesc());
    }

    private List<Map<String, Object>> toHotelCountList(List<Object[]> rows) {
        List<Map<String, Object>> result = new ArrayList<>();
        for (Object[] row : rows) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("hotelId", row[0]);
            m.put("hotelName", row[1]);
            m.put("bookingCount", row[2]);
            result.add(m);
        }
        return result;
    }
}
