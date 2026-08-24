package com.sanika.luxurystay1.controller;

import com.sanika.luxurystay1.entity.Payment;
import com.sanika.luxurystay1.entity.Role;
import com.sanika.luxurystay1.entity.User;
import com.sanika.luxurystay1.exception.ResourceNotFoundException;
import com.sanika.luxurystay1.service.BookingService;
import com.sanika.luxurystay1.service.PaymentService;
import com.sanika.luxurystay1.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/payments")
@CrossOrigin(origins = "*")
public class PaymentController {

    @Autowired
    private PaymentService paymentService;

    @Autowired
    private UserService userService;

    @Autowired
    private BookingService bookingService;

    // A payment has no direct "owner" field of its own — it belongs to
    // whoever owns the booking it's attached to. Same rule as bookings:
    // owner or ADMIN only, enforced server-side.
    private User currentUser(Principal principal) {
        if (principal == null) {
            throw new AccessDeniedException("Authentication required");
        }
        return userService.getByEmail(principal.getName());
    }

    private void assertOwnsPayment(Payment payment, Principal principal) {
        User current = currentUser(principal);
        boolean isAdmin = current.getRole() == Role.ADMIN;
        boolean isOwner = payment.getBooking() != null && payment.getBooking().getUser() != null
                && payment.getBooking().getUser().getEmail() != null
                && payment.getBooking().getUser().getEmail().equalsIgnoreCase(current.getEmail());
        if (!isAdmin && !isOwner) {
            throw new AccessDeniedException("You do not have access to this payment");
        }
    }

    // CREATE PAYMENT
    @PostMapping
    public ResponseEntity<Payment> createPayment(@RequestBody Payment payment, Principal principal) {

        // The request body only carries the booking's id (not the full
        // relation, so payment.getBooking().getUser() would always be
        // null here) — re-fetch the real, persisted booking to check
        // ownership against, then let the persisted (trusted) entity be
        // what gets linked, not whatever partial object the client sent.
        if (payment.getBooking() == null || payment.getBooking().getId() == null) {
            throw new ResourceNotFoundException("A valid bookingId is required to record a payment");
        }
        var booking = bookingService.getBookingById(payment.getBooking().getId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Booking not found with id: " + payment.getBooking().getId()));

        User current = currentUser(principal);
        boolean isAdmin = current.getRole() == Role.ADMIN;
        boolean isOwner = booking.getUser() != null && booking.getUser().getEmail() != null
                && booking.getUser().getEmail().equalsIgnoreCase(current.getEmail());
        if (!isAdmin && !isOwner) {
            throw new AccessDeniedException("You do not have access to this booking");
        }

        // The amount being "paid" must match what the booking actually
        // costs — otherwise a client could book a full-price stay and then
        // call this endpoint directly with an arbitrary (much smaller)
        // amount to mark it paid. Small tolerance for floating-point rounding.
        if (payment.getAmount() == null || booking.getTotalPrice() == null
                || Math.abs(payment.getAmount() - booking.getTotalPrice()) > 1.0) {
            throw new IllegalArgumentException("Payment amount does not match the booking total");
        }
        payment.setBooking(booking);

        Payment savedPayment = paymentService.savePayment(payment);

        return new ResponseEntity<>(savedPayment, HttpStatus.CREATED);
    }

    // GET ALL PAYMENTS (ADMIN ONLY)
    @org.springframework.security.access.prepost.PreAuthorize("hasRole('ADMIN')")
    @GetMapping
    public ResponseEntity<List<Payment>> getAllPayments() {

        return ResponseEntity.ok(paymentService.getAllPayments());
    }

    // GET PAYMENT BY ID
    @GetMapping("/{id}")
    public ResponseEntity<Payment> getPaymentById(@PathVariable Long id, Principal principal) {

        Payment payment = paymentService.getPaymentById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found with id: " + id));
        assertOwnsPayment(payment, principal);

        return ResponseEntity.ok(payment);
    }

    // GET PAYMENT BY BOOKING ID
    @GetMapping("/booking/{bookingId}")
    public ResponseEntity<Payment> getPaymentByBookingId(@PathVariable Long bookingId, Principal principal) {

        Payment payment = paymentService.getPaymentByBookingId(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found for booking id: " + bookingId));
        assertOwnsPayment(payment, principal);

        return ResponseEntity.ok(payment);
    }

    // UPDATE PAYMENT
    @PutMapping("/{id}")
    public ResponseEntity<Payment> updatePayment(
            @PathVariable Long id,
            @RequestBody Payment payment,
            Principal principal) {

        Payment existing = paymentService.getPaymentById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found with id: " + id));
        assertOwnsPayment(existing, principal);

        Payment updatedPayment = paymentService.updatePayment(id, payment);

        return ResponseEntity.ok(updatedPayment);
    }

    // DELETE PAYMENT (ADMIN ONLY — payments are financial records, not user-deletable)
    @org.springframework.security.access.prepost.PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deletePayment(@PathVariable Long id) {

        paymentService.deletePayment(id);

        return ResponseEntity.ok("Payment Deleted Successfully");
    }

    // ---------------------------------------------------------------
    // Razorpay
    // ---------------------------------------------------------------

    @Autowired
    private com.sanika.luxurystay1.service.RazorpayService razorpayService;

    // Frontend calls this first: create a Razorpay order for the given
    // amount, returns the order id + public key needed to open Razorpay
    // Checkout in the browser.
    @PostMapping("/razorpay/create-order")
    public ResponseEntity<java.util.Map<String, Object>> createRazorpayOrder(@RequestBody java.util.Map<String, Object> body) {
        double amount = Double.parseDouble(body.get("amount").toString());
        String receipt = "booking_" + body.getOrDefault("bookingId", System.currentTimeMillis());
        return ResponseEntity.ok(razorpayService.createOrder(amount, receipt));
    }

    // Frontend calls this after Razorpay Checkout succeeds, with the
    // order/payment id + signature it received — verified server-side
    // before the booking/payment is marked CONFIRMED/SUCCESS.
    @PostMapping("/razorpay/verify")
    public ResponseEntity<java.util.Map<String, Object>> verifyRazorpayPayment(@RequestBody java.util.Map<String, String> body) {
        String orderId = body.get("razorpayOrderId");
        String paymentId = body.get("razorpayPaymentId");
        String signature = body.get("razorpaySignature");

        boolean valid = razorpayService.verifySignature(orderId, paymentId, signature);

        java.util.Map<String, Object> result = new java.util.HashMap<>();
        result.put("valid", valid);
        result.put("message", valid ? "Payment verified" : "Signature mismatch — payment could not be verified");
        return ResponseEntity.ok(result);
    }

    @GetMapping("/razorpay/status")
    public ResponseEntity<java.util.Map<String, Object>> razorpayStatus() {
        return ResponseEntity.ok(java.util.Map.of("configured", razorpayService.isConfigured()));
    }
}