package com.sanika.luxurystay1.controller;

import com.sanika.luxurystay1.entity.Booking;
import com.sanika.luxurystay1.entity.Hotel;
import com.sanika.luxurystay1.entity.User;
import com.sanika.luxurystay1.exception.ResourceNotFoundException;
import com.sanika.luxurystay1.repository.BookingRepository;
import com.sanika.luxurystay1.repository.HotelRepository;
import com.sanika.luxurystay1.service.BookingService;
import com.sanika.luxurystay1.service.NotificationService;
import com.sanika.luxurystay1.service.UserService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

// Everything a hotel OWNER can do: manage their own hotels, review/accept
// bookings made on them, and see their own revenue — scoped strictly to
// hotels where hotel.owner == the logged-in user, so an owner can never see
// or touch another owner's data.
@RestController
@RequestMapping("/api/owner")
@CrossOrigin(origins = "*")
@PreAuthorize("hasRole('OWNER')")
public class OwnerController {

    @Autowired
    private HotelRepository hotelRepository;

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private BookingService bookingService;

    @Autowired
    private UserService userService;

    @Autowired
    private NotificationService notificationService;

    private User currentOwner(Principal principal) {
        return userService.getByEmail(principal.getName());
    }

    // ---- Hotels ----

    @GetMapping("/hotels")
    public ResponseEntity<List<Hotel>> myHotels(Principal principal) {
        return ResponseEntity.ok(hotelRepository.findByOwnerId(currentOwner(principal).getId()));
    }

    @PostMapping("/hotels")
    public ResponseEntity<Hotel> addHotel(@Valid @RequestBody Hotel hotel, Principal principal) {
        hotel.setOwner(currentOwner(principal));
        hotel.normalizeImages();
        // Owner-added hotels now go live immediately, same as when an ADMIN
        // adds one — full self-service hotel management, no approval gate.
        // (Hotel.approved already defaults to true; this used to force it
        // false here, which showed a "pending approval" badge on the
        // owner's dashboard that nothing ever actually cleared.)
        Hotel saved = hotelRepository.save(hotel);
        return new ResponseEntity<>(saved, HttpStatus.CREATED);
    }

    @PutMapping("/hotels/{id}")
    public ResponseEntity<Hotel> updateMyHotel(@PathVariable Long id, @Valid @RequestBody Hotel hotel, Principal principal) {
        Hotel existing = hotelRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Hotel not found with id: " + id));
        assertOwns(existing, principal);

        existing.setHotelName(hotel.getHotelName());
        existing.setCity(hotel.getCity());
        existing.setAddress(hotel.getAddress());
        existing.setPricePerNight(hotel.getPricePerNight());
        existing.setRating(hotel.getRating());
        existing.setDescription(hotel.getDescription());
        existing.setImageUrl(hotel.getImageUrl());
        existing.setImageUrls(hotel.getImageUrls());
        existing.setAvailable(hotel.isAvailable());
        existing.setAmenities(hotel.getAmenities());
        existing.setCategory(hotel.getCategory());
        existing.setDiscountPercent(hotel.getDiscountPercent());
        existing.setAvailableRooms(hotel.getAvailableRooms());
        existing.normalizeImages();

        return ResponseEntity.ok(hotelRepository.save(existing));
    }

    @DeleteMapping("/hotels/{id}")
    public ResponseEntity<String> deleteMyHotel(@PathVariable Long id, Principal principal) {
        Hotel existing = hotelRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Hotel not found with id: " + id));
        assertOwns(existing, principal);
        hotelRepository.deleteById(id);
        return ResponseEntity.ok("Hotel Deleted Successfully");
    }

    // ---- Bookings ----

    @GetMapping("/bookings")
    public ResponseEntity<List<Booking>> myHotelBookings(Principal principal) {
        List<Long> myHotelIds = hotelRepository.findByOwnerId(currentOwner(principal).getId())
                .stream().map(Hotel::getId).collect(Collectors.toList());

        List<Booking> bookings = bookingRepository.findAll().stream()
                .filter(b -> b.getHotel() != null && myHotelIds.contains(b.getHotel().getId()))
                .collect(Collectors.toList());

        return ResponseEntity.ok(bookings);
    }

    @PutMapping("/bookings/{id}/accept")
    public ResponseEntity<Booking> acceptBooking(@PathVariable Long id, Principal principal) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id: " + id));
        assertOwns(booking.getHotel(), principal);
        booking.setOwnerStatus("ACCEPTED");
        Booking saved = bookingRepository.save(booking);
        if (saved.getUser() != null) {
            notificationService.notify(saved.getUser().getEmail(), "Booking Accepted",
                    "The hotel has accepted your booking at " + saved.getHotel().getHotelName() + ".", "BOOKING");
        }
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/bookings/{id}/reject")
    public ResponseEntity<Booking> rejectBooking(@PathVariable Long id, Principal principal) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id: " + id));
        assertOwns(booking.getHotel(), principal);
        booking.setOwnerStatus("REJECTED");
        bookingRepository.save(booking);

        // Delegate the actual cancellation to BookingService so a rejected
        // booking is refunded exactly the same way a customer-initiated
        // cancellation is — this endpoint used to set bookingStatus directly
        // and skip that refund logic entirely, so "any payment will be
        // refunded" below wasn't actually true before this fix.
        Booking saved = bookingService.cancelBooking(id, "Rejected by hotel owner");
        if (saved.getUser() != null) {
            notificationService.notify(saved.getUser().getEmail(), "Booking Rejected",
                    "The hotel was unable to accept your booking at " + saved.getHotel().getHotelName() + ". Any payment will be refunded.", "BOOKING");
        }
        return ResponseEntity.ok(saved);
    }

    // ---- Analytics ----

    @GetMapping("/analytics/summary")
    public ResponseEntity<Map<String, Object>> summary(Principal principal) {
        List<Hotel> myHotels = hotelRepository.findByOwnerId(currentOwner(principal).getId());
        List<Long> myHotelIds = myHotels.stream().map(Hotel::getId).collect(Collectors.toList());

        List<Booking> myBookings = bookingRepository.findAll().stream()
                .filter(b -> b.getHotel() != null && myHotelIds.contains(b.getHotel().getId()))
                .collect(Collectors.toList());

        double revenue = myBookings.stream()
                .filter(b -> !"CANCELLED".equals(b.getBookingStatus()))
                .mapToDouble(b -> b.getTotalPrice() != null ? b.getTotalPrice() : 0.0)
                .sum();

        long todaysBookings = myBookings.stream()
                .filter(b -> b.getCreatedAt() != null && b.getCreatedAt().toLocalDate().isEqual(LocalDate.now()))
                .count();

        long pending = myBookings.stream().filter(b -> "PENDING".equals(b.getOwnerStatus())).count();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalHotels", myHotels.size());
        result.put("totalBookings", myBookings.size());
        result.put("todaysBookings", todaysBookings);
        result.put("totalRevenue", revenue);
        result.put("pendingRequests", pending);
        result.put("totalCustomers", myBookings.stream().map(b -> b.getUser() != null ? b.getUser().getId() : null).distinct().count());

        return ResponseEntity.ok(result);
    }

    private void assertOwns(Hotel hotel, Principal principal) {
        if (hotel == null || hotel.getOwner() == null || !hotel.getOwner().getEmail().equals(principal.getName())) {
            throw new org.springframework.security.access.AccessDeniedException("You do not own this hotel");
        }
    }
}
