package com.sanika.luxurystay1.service;

import com.sanika.luxurystay1.entity.Payment;

import java.util.List;
import java.util.Optional;

public interface PaymentService {

    Payment savePayment(Payment payment);

    List<Payment> getAllPayments();

    Optional<Payment> getPaymentById(Long id);

    Optional<Payment> getPaymentByBookingId(Long bookingId);

    Payment updatePayment(Long id, Payment payment);

    void deletePayment(Long id);
}