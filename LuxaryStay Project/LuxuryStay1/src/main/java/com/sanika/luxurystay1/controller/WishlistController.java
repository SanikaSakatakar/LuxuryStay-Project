package com.sanika.luxurystay1.controller;

import com.sanika.luxurystay1.entity.Wishlist;
import com.sanika.luxurystay1.service.WishlistService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/wishlist")
@CrossOrigin(origins = "*")
public class WishlistController {

    @Autowired
    private WishlistService wishlistService;

    // GET MY WISHLIST
    @GetMapping
    public ResponseEntity<List<Wishlist>> getMyWishlist(Principal principal) {
        return ResponseEntity.ok(wishlistService.getWishlist(principal.getName()));
    }

    // ADD HOTEL TO WISHLIST
    @PostMapping("/{hotelId}")
    public ResponseEntity<Wishlist> addToWishlist(@PathVariable Long hotelId, Principal principal) {
        return ResponseEntity.ok(wishlistService.addToWishlist(principal.getName(), hotelId));
    }

    // REMOVE HOTEL FROM WISHLIST
    @DeleteMapping("/{hotelId}")
    public ResponseEntity<String> removeFromWishlist(@PathVariable Long hotelId, Principal principal) {
        wishlistService.removeFromWishlist(principal.getName(), hotelId);
        return ResponseEntity.ok("Removed from wishlist");
    }
}
