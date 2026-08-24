package com.sanika.luxurystay1.service;

import com.sanika.luxurystay1.entity.Coupon;

import java.util.List;
import java.util.Optional;

public interface CouponService {

    Coupon saveCoupon(Coupon coupon);

    List<Coupon> getAllCoupons();

    Optional<Coupon> getCouponById(Long id);

    Coupon updateCoupon(Long id, Coupon coupon);

    void deleteCoupon(Long id);

    // Validates a coupon code against a booking amount and returns the discount amount (0 if invalid)
    java.util.Map<String, Object> applyCoupon(String code, Double bookingAmount);

    // Same validation/discount computation as applyCoupon, but does NOT
    // consume a usage slot — used for server-side re-validation of a coupon
    // during booking creation (the frontend's preview call already used
    // applyCoupon and consumed one usage; re-validating that same coupon
    // for the same checkout must not double-count it).
    java.util.Map<String, Object> validateCoupon(String code, Double bookingAmount);
}
