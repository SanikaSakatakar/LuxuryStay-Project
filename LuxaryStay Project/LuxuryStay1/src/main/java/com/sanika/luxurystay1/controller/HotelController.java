package com.sanika.luxurystay1.controller;

import com.sanika.luxurystay1.entity.Hotel;
import com.sanika.luxurystay1.service.HotelService;
import com.sanika.luxurystay1.service.RecommendationService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/hotels")
@CrossOrigin(origins = "*")
public class HotelController {

    @Autowired
    private HotelService hotelService;

    @Autowired
    private RecommendationService recommendationService;

    // CREATE HOTEL (ADMIN ONLY)
    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping
    public ResponseEntity<Hotel> createHotel(@Valid @RequestBody Hotel hotel) {

        Hotel savedHotel = hotelService.saveHotel(hotel);

        return new ResponseEntity<>(savedHotel, HttpStatus.CREATED);
    }

    // GET ALL HOTELS (USER + ADMIN)
    @GetMapping
    public ResponseEntity<List<Hotel>> getAllHotels() {

        return ResponseEntity.ok(hotelService.getAllHotels());
    }

    // GET ALL HOTELS — ADMIN ONLY, UNFILTERED (includes hotels still
    // pending approval so the admin actually has something to approve).
    // The public getAllHotels() above intentionally hides those.
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/all")
    public ResponseEntity<List<Hotel>> getAllHotelsForAdmin() {

        return ResponseEntity.ok(hotelService.getAllHotelsForAdmin());
    }

    // GET HOTEL BY ID (USER + ADMIN)
    @GetMapping("/{id}")
    public ResponseEntity<Hotel> getHotelById(@PathVariable Long id) {

        Optional<Hotel> hotel = hotelService.getHotelById(id);

        if (hotel.isPresent()) {
            return ResponseEntity.ok(hotel.get());
        }

        return ResponseEntity.notFound().build();
    }

    // UPDATE HOTEL (ADMIN ONLY)
    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{id}")
    public ResponseEntity<Hotel> updateHotel(
            @PathVariable Long id,
            @Valid @RequestBody Hotel hotel) {

        Hotel updatedHotel = hotelService.updateHotel(id, hotel);

        return ResponseEntity.ok(updatedHotel);
    }

    // DELETE HOTEL (ADMIN ONLY)
    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteHotel(@PathVariable Long id) {

        hotelService.deleteHotel(id);

        return ResponseEntity.ok("Hotel Deleted Successfully");
    }

    // GET HOTELS BY CITY (USER + ADMIN)
    @GetMapping("/city/{city}")
    public ResponseEntity<List<Hotel>> getHotelsByCity(@PathVariable String city) {

        return ResponseEntity.ok(hotelService.getHotelsByCity(city));
    }

    // SMART SEARCH: /api/hotels/search?keyword=&city=&minPrice=&maxPrice=&minRating=&amenity=
    @GetMapping("/search")
    public ResponseEntity<List<Hotel>> smartSearch(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) Double minPrice,
            @RequestParam(required = false) Double maxPrice,
            @RequestParam(required = false) Double minRating,
            @RequestParam(required = false) String amenity) {

        return ResponseEntity.ok(hotelService.smartSearch(keyword, city, minPrice, maxPrice, minRating, amenity));
    }

    // AI RECOMMENDATION: hotels tailored to this user's booking history, wishlist, budget & rating preference
    @GetMapping("/recommendations/{email}")
    public ResponseEntity<List<Hotel>> getRecommendations(
            @PathVariable String email,
            @RequestParam(defaultValue = "6") int limit) {

        return ResponseEntity.ok(recommendationService.recommendForUser(email, limit));
    }
}
