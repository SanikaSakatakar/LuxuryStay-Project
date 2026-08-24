package com.sanika.luxurystay1.exception;

// Thrown when a booking is requested for more rooms than are actually free
// for the given date range (real inventory check, not a generic 400).
public class RoomsNotAvailableException extends RuntimeException {
    public RoomsNotAvailableException(String message) {
        super(message);
    }
}
