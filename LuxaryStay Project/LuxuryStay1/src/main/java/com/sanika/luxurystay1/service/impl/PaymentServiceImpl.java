package com.sanika.luxurystay1.service.impl;

import com.sanika.luxurystay1.entity.Booking;
import com.sanika.luxurystay1.entity.Payment;
import com.sanika.luxurystay1.exception.ResourceNotFoundException;
import com.sanika.luxurystay1.repository.BookingRepository;
import com.sanika.luxurystay1.repository.PaymentRepository;
import com.sanika.luxurystay1.service.NotificationService;
import com.sanika.luxurystay1.service.PaymentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class PaymentServiceImpl implements PaymentService {

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private NotificationService notificationService;

    @Override
    public Payment savePayment(Payment payment) {
        if (payment.getPaymentDate() == null) {
            payment.setPaymentDate(LocalDateTime.now());
        }
        if (payment.getPaymentStatus() == null || payment.getPaymentStatus().isBlank()) {
            payment.setPaymentStatus("SUCCESS");
        }
        Payment saved = paymentRepository.save(payment);

        // The incoming payload only carries the booking id, not the full
        // relation — re-fetch to get the user/email for the notification.
        if ("SUCCESS".equals(saved.getPaymentStatus()) && saved.getBooking() != null) {
            bookingRepository.findById(saved.getBooking().getId()).ifPresent(booking -> {
                if (booking.getUser() != null) {
                    notificationService.notify(booking.getUser().getEmail(), "Payment Successful",
                            "Your payment of Rs. " + saved.getAmount() + " was successful.", "PAYMENT");
                }
            });
        }

        return saved;
    }

    @Override
    public List<Payment> getAllPayments() {
        return paymentRepository.findAll();
    }

    @Override
    public Optional<Payment> getPaymentById(Long id) {
        return paymentRepository.findById(id);
    }

    @Override
    public Optional<Payment> getPaymentByBookingId(Long bookingId) {
        return paymentRepository.findByBookingId(bookingId);
    }

    @Override
    public Payment updatePayment(Long id, Payment payment) {
        Payment existing = paymentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found with id: " + id));

        existing.setAmount(payment.getAmount());
        existing.setPaymentMethod(payment.getPaymentMethod());
        existing.setPaymentStatus(payment.getPaymentStatus());

        return paymentRepository.save(existing);
    }

    @Override
    public void deletePayment(Long id) {
        if (!paymentRepository.existsById(id)) {
            throw new ResourceNotFoundException("Payment not found with id: " + id);
        }
        paymentRepository.deleteById(id);
    }
}
