package com.sanika.luxurystay1.service;

import com.sanika.luxurystay1.entity.Booking;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface BookingService {

    Booking saveBooking(Booking booking);

    List<Booking> getAllBookings();

    Optional<Booking> getBookingById(Long id);

    List<Booking> getBookingsByCustomerEmail(String email);

    void deleteBooking(Long id);

    Booking updateBooking(Long id, Booking booking);

    Booking cancelBooking(Long id, String reason);

    // ADMIN approval workflow. Both throw ResourceNotFoundException if the
    // booking doesn't exist, and IllegalStateException (-> 409) if the
    // booking's adminStatus is already APPROVED or REJECTED.
    Booking approveBooking(Long id);

    Booking rejectBooking(Long id, String reason);

    Booking modifyBooking(Long id, LocalDate checkIn, LocalDate checkOut, Integer guests);

    // Rooms of `roomTypeId` still free for [checkIn, checkOut). Source of
    // truth for both the frontend's "X rooms left" display and the
    // server-side check enforced when a booking is actually created.
    int getAvailableRooms(Long roomTypeId, LocalDate checkIn, LocalDate checkOut);
}
