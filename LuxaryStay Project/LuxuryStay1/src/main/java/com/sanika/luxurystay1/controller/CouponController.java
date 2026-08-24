package com.sanika.luxurystay1.controller;

import com.sanika.luxurystay1.entity.Coupon;
import com.sanika.luxurystay1.service.CouponService;
import com.sanika.luxurystay1.service.NotificationService;

import jakarta.validation.Valid;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/coupons")
@CrossOrigin(origins = "*")
public class CouponController {

    @Autowired
    private CouponService couponService;

    @Autowired
    private NotificationService notificationService;


    // Create Coupon - Admin Only
    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping
    public ResponseEntity<Coupon> createCoupon(
            @Valid @RequestBody Coupon coupon) {

        Coupon savedCoupon = couponService.saveCoupon(coupon);
        return new ResponseEntity<>(savedCoupon, HttpStatus.CREATED);
    }


    // Get All Coupons - Admin Only
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping
    public ResponseEntity<List<Coupon>> getAllCoupons() {

        return ResponseEntity.ok(couponService.getAllCoupons());
    }


    // Get Coupon By ID
    @GetMapping("/{id}")
    public ResponseEntity<Coupon> getCouponById(@PathVariable Long id) {

        Optional<Coupon> coupon = couponService.getCouponById(id);

        return coupon
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }


    // Update Coupon - Admin Only
    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{id}")
    public ResponseEntity<Coupon> updateCoupon(
            @PathVariable Long id,
            @Valid @RequestBody Coupon coupon) {

        Coupon updatedCoupon = couponService.updateCoupon(id, coupon);
        return ResponseEntity.ok(updatedCoupon);
    }


    // Delete Coupon - Admin Only
    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteCoupon(@PathVariable Long id) {

        couponService.deleteCoupon(id);
        return ResponseEntity.ok("Coupon Deleted Successfully");
    }


    // Apply / Validate Coupon
    @PostMapping("/apply")
    public ResponseEntity<Map<String, Object>> applyCoupon(
            @RequestBody Map<String, Object> body,
            Principal principal) {

        // Validate request body
        if (body.get("code") == null || body.get("bookingAmount") == null) {
            return ResponseEntity.badRequest().build();
        }

        String code = body.get("code").toString().trim();

        Double amount;
        try {
            amount = Double.valueOf(body.get("bookingAmount").toString());
        } catch (NumberFormatException e) {
            return ResponseEntity.badRequest().build();
        }

        // Apply coupon
        Map<String, Object> result =
                couponService.applyCoupon(code, amount);

        // Send notification if coupon is valid
        if (Boolean.TRUE.equals(result.get("valid")) && principal != null) {

            Object discountObj = result.get("discountAmount");

            double discountAmount = 0;

            if (discountObj instanceof Number) {
                discountAmount = ((Number) discountObj).doubleValue();
            }

            notificationService.notify(
                    principal.getName(),
                    "Coupon Applied",
                    "Coupon " + code
                            + " applied successfully! You saved Rs. "
                            + Math.round(discountAmount) + ".",
                    "COUPON"
            );
        }

        return ResponseEntity.ok(result);
    }
}