package com.sanika.luxurystay1.service.impl;

import com.sanika.luxurystay1.entity.Hotel;
import com.sanika.luxurystay1.exception.ResourceNotFoundException;
import com.sanika.luxurystay1.repository.HotelRepository;
import com.sanika.luxurystay1.service.HotelService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class HotelServiceImpl implements HotelService {

    @Autowired
    private HotelRepository hotelRepository;

    // Cached (Redis if CACHE_TYPE=redis, in-memory otherwise) — hotel listing
    // is read far more than it's written, so this is the highest-value spot
    // for the "Redis Cache" requirement. Evicted on any write below so the
    // cache never serves stale data after an admin edits a hotel.
    @Override
    @CacheEvict(value = "hotels", allEntries = true)
    public Hotel saveHotel(Hotel hotel) {
        hotel.normalizeImages();
        return hotelRepository.save(hotel);
    }

    @Override
    @Cacheable(value = "hotels", key = "'all'")
    public List<Hotel> getAllHotels() {
        // Public listing must never include a hotel an owner submitted that
        // ADMIN hasn't approved yet — otherwise the approval workflow is
        // purely cosmetic and unapproved hotels are already live/bookable.
        // Admin's own hotel-management screen needs the full unfiltered
        // list (including pending ones, so there's something to approve) —
        // that's getAllHotelsForAdmin() below, a separate cache entry.
        return hotelRepository.findAll().stream()
                .filter(Hotel::isApproved)
                .collect(Collectors.toList());
    }

    @Override
    @Cacheable(value = "hotels", key = "'admin-all'")
    public List<Hotel> getAllHotelsForAdmin() {
        return hotelRepository.findAll();
    }

    @Override
    @Cacheable(value = "hotels", key = "#id")
    public Optional<Hotel> getHotelById(Long id) {
        return hotelRepository.findById(id);
    }

    @Override
    @CacheEvict(value = "hotels", allEntries = true)
    public Hotel updateHotel(Long id, Hotel hotel) {
        Hotel existing = hotelRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Hotel not found with id: " + id));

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
        existing.setLatitude(hotel.getLatitude());
        existing.setLongitude(hotel.getLongitude());
        existing.normalizeImages();

        return hotelRepository.save(existing);
    }

    @Override
    @CacheEvict(value = "hotels", allEntries = true)
    public void deleteHotel(Long id) {
        if (!hotelRepository.existsById(id)) {
            throw new ResourceNotFoundException("Hotel not found with id: " + id);
        }
        hotelRepository.deleteById(id);
    }

    @Override
    public List<Hotel> getHotelsByCity(String city) {
        return hotelRepository.findByCityIgnoreCase(city).stream()
                .filter(Hotel::isApproved)
                .collect(Collectors.toList());
    }

    @Override
    public List<Hotel> smartSearch(String keyword, String city, Double minPrice, Double maxPrice,
                                    Double minRating, String amenity) {
        return hotelRepository.findAll().stream()
                .filter(Hotel::isApproved)
                .filter(h -> keyword == null || keyword.isBlank()
                        || h.getHotelName().toLowerCase().contains(keyword.toLowerCase())
                        || (h.getDescription() != null && h.getDescription().toLowerCase().contains(keyword.toLowerCase()))
                        || h.getCity().toLowerCase().contains(keyword.toLowerCase()))
                .filter(h -> city == null || city.isBlank() || h.getCity().equalsIgnoreCase(city))
                .filter(h -> minPrice == null || (h.getPricePerNight() != null && h.getPricePerNight() >= minPrice))
                .filter(h -> maxPrice == null || (h.getPricePerNight() != null && h.getPricePerNight() <= maxPrice))
                .filter(h -> minRating == null || (h.getRating() != null && h.getRating() >= minRating))
                .filter(h -> amenity == null || amenity.isBlank()
                        || (h.getAmenities() != null && h.getAmenities().toLowerCase().contains(amenity.toLowerCase())))
                .collect(Collectors.toList());
    }
}
