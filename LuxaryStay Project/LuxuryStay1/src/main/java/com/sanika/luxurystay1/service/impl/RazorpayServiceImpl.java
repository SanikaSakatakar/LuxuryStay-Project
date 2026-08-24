package com.sanika.luxurystay1.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sanika.luxurystay1.service.RazorpayService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;

// Talks to the real Razorpay REST API directly over HttpClient (JDK 21
// built-in) rather than pulling in the razorpay-java SDK as a new Maven
// dependency — same result, one less thing that can fail to resolve.
// Docs: https://razorpay.com/docs/api/orders/ and /payments/#refunds
@Service
public class RazorpayServiceImpl implements RazorpayService {

    private static final Logger log = LoggerFactory.getLogger(RazorpayServiceImpl.class);
    private static final String BASE_URL = "https://api.razorpay.com/v1";

    @Value("${razorpay.key.id:}")
    private String keyId;

    @Value("${razorpay.key.secret:}")
    private String keySecret;

    private final HttpClient httpClient = HttpClient.newHttpClient();
    private final ObjectMapper mapper = new ObjectMapper();

    @Override
    public boolean isConfigured() {
        return keyId != null && !keyId.isBlank() && keySecret != null && !keySecret.isBlank();
    }

    private String basicAuthHeader() {
        String creds = keyId + ":" + keySecret;
        return "Basic " + Base64.getEncoder().encodeToString(creds.getBytes(StandardCharsets.UTF_8));
    }

    @Override
    public Map<String, Object> createOrder(double amountInRupees, String receipt) {
        Map<String, Object> result = new HashMap<>();

        if (!isConfigured()) {
            result.put("configured", false);
            result.put("message", "Razorpay keys are not configured on the server (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET).");
            return result;
        }

        try {
            long paise = Math.round(amountInRupees * 100);
            String body = mapper.writeValueAsString(Map.of(
                    "amount", paise,
                    "currency", "INR",
                    "receipt", receipt
            ));

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(BASE_URL + "/orders"))
                    .header("Content-Type", "application/json")
                    .header("Authorization", basicAuthHeader())
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            JsonNode json = mapper.readTree(response.body());

            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                result.put("configured", true);
                result.put("orderId", json.path("id").asText());
                result.put("amount", json.path("amount").asLong());
                result.put("currency", json.path("currency").asText());
                result.put("keyId", keyId);
            } else {
                result.put("configured", true);
                result.put("error", true);
                result.put("message", json.path("error").path("description").asText("Razorpay order creation failed"));
            }
        } catch (Exception e) {
            log.error("Razorpay createOrder failed: {}", e.getMessage());
            result.put("configured", true);
            result.put("error", true);
            result.put("message", "Could not reach Razorpay: " + e.getMessage());
        }

        return result;
    }

    @Override
    public boolean verifySignature(String orderId, String paymentId, String signature) {
        if (!isConfigured()) return false;
        try {
            String payload = orderId + "|" + paymentId;
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(keySecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] hash = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder();
            for (byte b : hash) hex.append(String.format("%02x", b));
            return hex.toString().equals(signature);
        } catch (Exception e) {
            log.error("Razorpay signature verification failed: {}", e.getMessage());
            return false;
        }
    }

    @Override
    public String refundPayment(String paymentId, double amountInRupees) {
        if (!isConfigured() || paymentId == null) return null;

        try {
            long paise = Math.round(amountInRupees * 100);
            String body = mapper.writeValueAsString(Map.of("amount", paise));

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(BASE_URL + "/payments/" + paymentId + "/refund"))
                    .header("Content-Type", "application/json")
                    .header("Authorization", basicAuthHeader())
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            JsonNode json = mapper.readTree(response.body());

            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                return json.path("id").asText();
            }
            log.error("Razorpay refund failed: {}", response.body());
            return null;
        } catch (Exception e) {
            log.error("Razorpay refund call failed: {}", e.getMessage());
            return null;
        }
    }
}
