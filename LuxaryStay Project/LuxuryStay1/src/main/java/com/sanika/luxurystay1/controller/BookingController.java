package com.sanika.luxurystay1.controller;

import com.sanika.luxurystay1.entity.Booking;
import com.sanika.luxurystay1.entity.Role;
import com.sanika.luxurystay1.entity.User;
import com.sanika.luxurystay1.exception.ResourceNotFoundException;
import com.sanika.luxurystay1.service.BookingService;
import com.sanika.luxurystay1.service.UserService;
import com.sanika.luxurystay1.util.SimplePdfGenerator;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/bookings")
@CrossOrigin(origins = "*")
public class BookingController {

    @Autowired
    private BookingService bookingService;

    @Autowired
    private UserService userService;

    // ---------------------------------------------------------------
    // Ownership enforcement: a logged-in user may only view/modify/
    // cancel/delete their OWN bookings and download their OWN invoice.
    // ADMIN can access any booking. This is enforced here (server-side),
    // not just hidden in the UI.
    // ---------------------------------------------------------------
    private User currentUser(Principal principal) {
        if (principal == null) {
            throw new AccessDeniedException("Authentication required");
        }
        return userService.getByEmail(principal.getName());
    }

    private void assertOwnsBooking(Booking booking, Principal principal) {
        User current = currentUser(principal);
        boolean isAdmin = current.getRole() == Role.ADMIN;
        boolean isOwner = booking.getUser() != null && booking.getUser().getEmail() != null
                && booking.getUser().getEmail().equalsIgnoreCase(current.getEmail());
        if (!isAdmin && !isOwner) {
            throw new AccessDeniedException("You do not have access to this booking");
        }
    }

    private void assertSelfOrAdmin(String requestedEmail, Principal principal) {
        User current = currentUser(principal);
        if (requestedEmail.equalsIgnoreCase(current.getEmail())) {
            return;
        }
        if (current.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("You do not have access to this resource");
        }
    }

    // CREATE BOOKING
    @PostMapping
    public ResponseEntity<Booking> createBooking(@RequestBody Booking booking, Principal principal) {

        // The booking always belongs to whoever is actually logged in —
        // never trust a user id the client sends in the request body,
        // otherwise anyone could create bookings "as" another user.
        booking.setUser(currentUser(principal));

        Booking savedBooking = bookingService.saveBooking(booking);

        return new ResponseEntity<>(savedBooking, HttpStatus.CREATED);
    }

    // GET ALL BOOKINGS (ADMIN ONLY)
    @org.springframework.security.access.prepost.PreAuthorize("hasRole('ADMIN')")
    @GetMapping
    public ResponseEntity<List<Booking>> getAllBookings() {

        return ResponseEntity.ok(bookingService.getAllBookings());
    }

    // ROOM AVAILABILITY — real inventory check, source of truth for both the
    // "select dates" screen and the actual booking-creation validation
    // below. Public: a visitor should be able to see room availability
    // before logging in, same as browsing hotels.
    @GetMapping("/availability")
    public ResponseEntity<Map<String, Object>> checkAvailability(
            @RequestParam Long roomTypeId,
            @RequestParam @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) LocalDate checkIn,
            @RequestParam @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) LocalDate checkOut) {

        int available = bookingService.getAvailableRooms(roomTypeId, checkIn, checkOut);
        return ResponseEntity.ok(Map.of("roomTypeId", roomTypeId, "availableRooms", available));
    }

    // GET BOOKING BY ID
    @GetMapping("/{id}")
    public ResponseEntity<Booking> getBookingById(@PathVariable Long id, Principal principal) {

        Booking booking = bookingService.getBookingById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id: " + id));
        assertOwnsBooking(booking, principal);

        return ResponseEntity.ok(booking);
    }

    // GET BOOKINGS BY CUSTOMER EMAIL
    @GetMapping("/email/{email}")
    public ResponseEntity<List<Booking>> getBookingsByCustomerEmail(@PathVariable String email, Principal principal) {

        assertSelfOrAdmin(email, principal);

        return ResponseEntity.ok(bookingService.getBookingsByCustomerEmail(email));
    }

    // UPDATE BOOKING
    @PutMapping("/{id}")
    public ResponseEntity<Booking> updateBooking(
            @PathVariable Long id,
            @RequestBody Booking booking,
            Principal principal) {

        Booking existing = bookingService.getBookingById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id: " + id));
        assertOwnsBooking(existing, principal);

        Booking updatedBooking = bookingService.updateBooking(id, booking);

        return ResponseEntity.ok(updatedBooking);
    }

    // ADMIN: APPROVE a pending booking
    @org.springframework.security.access.prepost.PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{id}/approve")
    public ResponseEntity<Booking> approveBooking(@PathVariable Long id) {
        return ResponseEntity.ok(bookingService.approveBooking(id));
    }

    // ADMIN: REJECT a pending booking
    @org.springframework.security.access.prepost.PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{id}/reject")
    public ResponseEntity<Booking> rejectBooking(@PathVariable Long id, @RequestBody(required = false) Map<String, String> body) {
        String reason = body != null ? body.get("reason") : null;
        return ResponseEntity.ok(bookingService.rejectBooking(id, reason));
    }

    // CANCEL BOOKING
    @PutMapping("/{id}/cancel")
    public ResponseEntity<Booking> cancelBooking(@PathVariable Long id, @RequestBody(required = false) Map<String, String> body, Principal principal) {
        Booking existing = bookingService.getBookingById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id: " + id));
        assertOwnsBooking(existing, principal);

        String reason = body != null ? body.getOrDefault("reason", "Cancelled by user") : "Cancelled by user";
        return ResponseEntity.ok(bookingService.cancelBooking(id, reason));
    }

    // MODIFY BOOKING (dates / guests)
    @PutMapping("/{id}/modify")
    public ResponseEntity<Booking> modifyBooking(@PathVariable Long id, @RequestBody Map<String, Object> body, Principal principal) {
        Booking existing = bookingService.getBookingById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id: " + id));
        assertOwnsBooking(existing, principal);

        LocalDate checkIn = body.get("checkInDate") != null ? LocalDate.parse(body.get("checkInDate").toString()) : null;
        LocalDate checkOut = body.get("checkOutDate") != null ? LocalDate.parse(body.get("checkOutDate").toString()) : null;
        Integer guests = body.get("guests") != null ? Integer.valueOf(body.get("guests").toString()) : null;

        return ResponseEntity.ok(bookingService.modifyBooking(id, checkIn, checkOut, guests));
    }

    // BOOKING STATUS TIMELINE
    @GetMapping("/{id}/timeline")
    public ResponseEntity<List<Map<String, String>>> getBookingTimeline(@PathVariable Long id, Principal principal) {
        Booking booking = bookingService.getBookingById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id: " + id));
        assertOwnsBooking(booking, principal);

        List<Map<String, String>> timeline = new ArrayList<>();
        timeline.add(Map.of("stage", "Booking Placed", "timestamp", String.valueOf(booking.getCreatedAt()), "done", "true"));
        timeline.add(Map.of("stage", "Payment", "timestamp", "", "done",
                booking.getBookingStatus() != null && !booking.getBookingStatus().equals("PENDING") ? "true" : "false"));
        timeline.add(Map.of("stage", "Confirmed", "timestamp", "", "done",
                "CONFIRMED".equals(booking.getBookingStatus()) || "MODIFIED".equals(booking.getBookingStatus()) ? "true" : "false"));
        timeline.add(Map.of("stage", "Stay Completed", "timestamp", "", "done",
                "COMPLETED".equals(booking.getBookingStatus()) ? "true" : "false"));
        if ("CANCELLED".equals(booking.getBookingStatus())) {
            timeline.add(Map.of("stage", "Cancelled", "timestamp", String.valueOf(booking.getCancelledAt()), "done", "true"));
        }

        return ResponseEntity.ok(timeline);
    }

    // DELETE BOOKING
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteBooking(@PathVariable Long id, Principal principal) {

        Booking existing = bookingService.getBookingById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id: " + id));
        assertOwnsBooking(existing, principal);

        bookingService.deleteBooking(id);

        return ResponseEntity.ok("Booking Deleted Successfully");
    }

    // DOWNLOAD PDF INVOICE
    @GetMapping("/{id}/invoice")
    public ResponseEntity<byte[]> downloadInvoice(@PathVariable Long id, Principal principal) {

        Booking booking = bookingService.getBookingById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id: " + id));
        assertOwnsBooking(booking, principal);

        List<String> lines = new ArrayList<>();
        lines.add("Booking ID: " + booking.getId());
        if (booking.getHotel() != null) {
            lines.add("Hotel: " + booking.getHotel().getHotelName());
            lines.add("City: " + booking.getHotel().getCity());
        }
        if (booking.getRoomType() != null) {
            lines.add("Room Type: " + booking.getRoomType().getTypeName());
        }
        if (booking.getUser() != null) {
            lines.add("Guest: " + booking.getUser().getFullName());
            lines.add("Email: " + booking.getUser().getEmail());
        }
        lines.add("Check-In: " + booking.getCheckInDate());
        lines.add("Check-Out: " + booking.getCheckOutDate());
        lines.add("Status: " + booking.getBookingStatus());
        if (booking.getCouponCode() != null) {
            lines.add("Coupon Applied: " + booking.getCouponCode() + " (-Rs. " + booking.getDiscountAmount() + ")");
        }
        lines.add("Total Paid: Rs. " + booking.getTotalPrice());
        lines.add("GST (18% incl.): Rs. " + String.format("%.2f", booking.getTotalPrice() != null ? booking.getTotalPrice() * 0.18 / 1.18 : 0));
        lines.add("");
        lines.add("Thank you for booking with LuxuryStay.");

        byte[] pdfBytes = SimplePdfGenerator.generateInvoice("LuxuryStay - Booking Invoice", lines);

        HttpHeaders headers = new HttpHeaders();
        headers.add(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=invoice-" + booking.getId() + ".pdf");

        return ResponseEntity.ok()
                .headers(headers)
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdfBytes);
    }
}
