package com.sanika.luxurystay1.service;

import java.util.Map;

public interface RazorpayService {

    boolean isConfigured();

    // Returns a map with orderId, amount, currency, keyId (keyId is safe to
    // send to the frontend — it's the public key, not the secret).
    Map<String, Object> createOrder(double amountInRupees, String receipt);

    boolean verifySignature(String orderId, String paymentId, String signature);

    // Returns the refund id on success, null if not configured/failed.
    String refundPayment(String paymentId, double amountInRupees);
}
