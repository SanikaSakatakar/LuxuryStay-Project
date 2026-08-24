package com.sanika.luxurystay1.service;

import com.sanika.luxurystay1.entity.Hotel;
import com.sanika.luxurystay1.entity.User;
import com.sanika.luxurystay1.entity.Wishlist;
import com.sanika.luxurystay1.exception.ResourceNotFoundException;
import com.sanika.luxurystay1.repository.HotelRepository;
import com.sanika.luxurystay1.repository.UserRepository;
import com.sanika.luxurystay1.repository.WishlistRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class WishlistService {

    @Autowired
    private WishlistRepository wishlistRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private HotelRepository hotelRepository;

    public List<Wishlist> getWishlist(String email) {
        return wishlistRepository.findByUserEmail(email);
    }

    public Wishlist addToWishlist(String email, Long hotelId) {

        if (wishlistRepository.existsByUserEmailAndHotelId(email, hotelId)) {
            throw new IllegalArgumentException("Hotel is already in wishlist");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + email));

        Hotel hotel = hotelRepository.findById(hotelId)
                .orElseThrow(() -> new ResourceNotFoundException("Hotel not found with id: " + hotelId));

        Wishlist wishlist = new Wishlist();
        wishlist.setUser(user);
        wishlist.setHotel(hotel);

        return wishlistRepository.save(wishlist);
    }

    public void removeFromWishlist(String email, Long hotelId) {
        Wishlist wishlist = wishlistRepository.findByUserEmailAndHotelId(email, hotelId)
                .orElseThrow(() -> new ResourceNotFoundException("Hotel not found in wishlist"));

        wishlistRepository.delete(wishlist);
    }
}
