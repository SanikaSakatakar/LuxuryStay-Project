package com.sanika.luxurystay1.service.impl;

import com.sanika.luxurystay1.entity.Coupon;
import com.sanika.luxurystay1.exception.ResourceNotFoundException;
import com.sanika.luxurystay1.repository.CouponRepository;
import com.sanika.luxurystay1.service.CouponService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class CouponServiceImpl implements CouponService {

    @Autowired
    private CouponRepository couponRepository;

    @Override
    public Coupon saveCoupon(Coupon coupon) {
        return couponRepository.save(coupon);
    }

    @Override
    public List<Coupon> getAllCoupons() {
        return couponRepository.findAll();
    }

    @Override
    public Optional<Coupon> getCouponById(Long id) {
        return couponRepository.findById(id);
    }

    @Override
    public Coupon updateCoupon(Long id, Coupon coupon) {
        Coupon existing = couponRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Coupon not found with id: " + id));

        existing.setCode(coupon.getCode());
        existing.setDescription(coupon.getDescription());
        existing.setDiscountType(coupon.getDiscountType());
        existing.setDiscountValue(coupon.getDiscountValue());
        existing.setMinBookingAmount(coupon.getMinBookingAmount());
        existing.setMaxDiscountAmount(coupon.getMaxDiscountAmount());
        existing.setValidFrom(coupon.getValidFrom());
        existing.setValidTill(coupon.getValidTill());
        existing.setUsageLimit(coupon.getUsageLimit());
        existing.setOfferType(coupon.getOfferType());
        existing.setActive(coupon.isActive());

        return couponRepository.save(existing);
    }

    @Override
    public void deleteCoupon(Long id) {
        if (!couponRepository.existsById(id)) {
            throw new ResourceNotFoundException("Coupon not found with id: " + id);
        }
        couponRepository.deleteById(id);
    }

    @Override
    public Map<String, Object> applyCoupon(String code, Double bookingAmount) {
        Map<String, Object> result = validate(code, bookingAmount);
        // Only the explicit "apply during checkout preview" path consumes a
        // usage slot — the booking-creation re-validation (validateOnly)
        // must NOT increment this a second time for the same booking.
        if (Boolean.TRUE.equals(result.get("valid"))) {
            couponRepository.findByCodeIgnoreCase(code).ifPresent(c -> {
                c.setTimesUsed(c.getTimesUsed() + 1);
                couponRepository.save(c);
            });
        }
        return result;
    }

    @Override
    public Map<String, Object> validateCoupon(String code, Double bookingAmount) {
        return validate(code, bookingAmount);
    }

    // Pure computation, no side effects — shared by applyCoupon (which then
    // increments usage) and validateCoupon (which doesn't).
    private Map<String, Object> validate(String code, Double bookingAmount) {
        Map<String, Object> result = new HashMap<>();

        if (code == null || code.isBlank()) {
            result.put("valid", false);
            result.put("message", "Invalid coupon code");
            return result;
        }

        Optional<Coupon> couponOpt = couponRepository.findByCodeIgnoreCase(code);

        if (couponOpt.isEmpty()) {
            result.put("valid", false);
            result.put("message", "Invalid coupon code");
            return result;
        }

        Coupon coupon = couponOpt.get();
        LocalDate today = LocalDate.now();

        if (!coupon.isActive()
                || (coupon.getValidFrom() != null && today.isBefore(coupon.getValidFrom()))
                || (coupon.getValidTill() != null && today.isAfter(coupon.getValidTill()))
                || (coupon.getUsageLimit() != null && coupon.getTimesUsed() >= coupon.getUsageLimit())
                || bookingAmount < coupon.getMinBookingAmount()) {
            result.put("valid", false);
            result.put("message", "This coupon is not applicable to your booking");
            return result;
        }

        double discount;
        if ("PERCENTAGE".equalsIgnoreCase(coupon.getDiscountType())) {
            discount = bookingAmount * (coupon.getDiscountValue() / 100.0);
            if (coupon.getMaxDiscountAmount() != null) {
                discount = Math.min(discount, coupon.getMaxDiscountAmount());
            }
        } else {
            discount = coupon.getDiscountValue();
        }
        discount = Math.min(discount, bookingAmount);

        result.put("valid", true);
        result.put("discountAmount", discount);
        result.put("finalAmount", bookingAmount - discount);
        result.put("message", "Coupon applied successfully");
        return result;
    }
}
