package com.sanika.luxurystay1.service.impl;

import com.sanika.luxurystay1.entity.Booking;
import com.sanika.luxurystay1.entity.Hotel;
import com.sanika.luxurystay1.entity.Payment;
import com.sanika.luxurystay1.entity.RoomType;
import com.sanika.luxurystay1.exception.ResourceNotFoundException;
import com.sanika.luxurystay1.exception.RoomsNotAvailableException;
import com.sanika.luxurystay1.repository.BookingRepository;
import com.sanika.luxurystay1.repository.HotelRepository;
import com.sanika.luxurystay1.repository.PaymentRepository;
import com.sanika.luxurystay1.repository.RoomTypeRepository;
import com.sanika.luxurystay1.service.BookingService;
import com.sanika.luxurystay1.service.CouponService;
import com.sanika.luxurystay1.service.EmailService;
import com.sanika.luxurystay1.service.RazorpayService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class BookingServiceImpl implements BookingService {

    // Matches the 12% shown on the frontend's booking summary — kept as one
    // named constant here so backend and frontend totals actually agree,
    // and so it's a single place to change if the tax rate ever does.
    private static final double TAX_RATE = 0.12;

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private HotelRepository hotelRepository;

    @Autowired
    private RoomTypeRepository roomTypeRepository;

    @Autowired
    private CouponService couponService;

    @Autowired
    private RazorpayService razorpayService;

    @Autowired
    private EmailService emailService;

    @Autowired
    private com.sanika.luxurystay1.service.NotificationService notificationService;

    @Override
    @Transactional
    public Booking saveBooking(Booking booking) {
        if (booking.getCheckInDate() == null || booking.getCheckOutDate() == null) {
            throw new IllegalArgumentException("Check-in and check-out dates are required");
        }
        if (!booking.getCheckOutDate().isAfter(booking.getCheckInDate())) {
            throw new IllegalArgumentException("Check-out date must be after check-in date");
        }
        if (booking.getHotel() == null || booking.getHotel().getId() == null) {
            throw new IllegalArgumentException("A hotel is required to create a booking");
        }

        long nights = ChronoUnit.DAYS.between(booking.getCheckInDate(), booking.getCheckOutDate());
        int numberOfRooms = booking.getNumberOfRooms() != null && booking.getNumberOfRooms() > 0
                ? booking.getNumberOfRooms() : 1;

        double nightlyRate;
        Hotel hotel;
        RoomType roomType = null;

        if (booking.getRoomType() != null && booking.getRoomType().getId() != null) {
            // Lock the room type row for the duration of this transaction so
            // two concurrent bookings for the last room can't both read
            // "available" and both succeed — the second request blocks here
            // until the first commits, then re-checks against the updated
            // booking count below.
            roomType = roomTypeRepository.findByIdForUpdate(booking.getRoomType().getId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Room type not found with id: " + booking.getRoomType().getId()));
            hotel = roomType.getHotel();
            nightlyRate = roomType.getPricePerNight();

            int alreadyBooked = sumOrZero(bookingRepository.sumBookedRoomsForRoomType(
                    roomType.getId(), booking.getCheckInDate(), booking.getCheckOutDate()));
            int available = (roomType.getTotalRooms() != null ? roomType.getTotalRooms() : 1) - alreadyBooked;
            if (numberOfRooms > available) {
                throw new RoomsNotAvailableException(
                        "Only " + Math.max(available, 0) + " \"" + roomType.getTypeName() + "\" room(s) left for those dates");
            }
        } else {
            // No specific room type chosen — fall back to hotel-level
            // inventory (Hotel.availableRooms), same overlap logic.
            hotel = hotelRepository.findByIdForUpdate(booking.getHotel().getId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Hotel not found with id: " + booking.getHotel().getId()));
            nightlyRate = hotel.getPricePerNight() != null ? hotel.getPricePerNight() : 0.0;

            int alreadyBooked = sumOrZero(bookingRepository.sumBookedRoomsForHotel(
                    hotel.getId(), booking.getCheckInDate(), booking.getCheckOutDate()));
            int available = (hotel.getAvailableRooms() != null ? hotel.getAvailableRooms() : 1) - alreadyBooked;
            if (numberOfRooms > available) {
                throw new RoomsNotAvailableException(
                        "Only " + Math.max(available, 0) + " room(s) left at " + hotel.getHotelName() + " for those dates");
            }
        }

        // A hotel that's been deactivated (available=false) or is still
        // awaiting admin approval (an owner-submitted hotel) must never be
        // bookable — the public listing already hides these, but that's a
        // client-side filter; the backend has to enforce it too, or anyone
        // who still has/guesses the hotel id could book it directly via the
        // API.
        if (!hotel.isApproved()) {
            throw new IllegalStateException("This hotel is awaiting admin approval and cannot be booked yet");
        }
        if (!hotel.isAvailable()) {
            throw new IllegalStateException(hotel.getHotelName() + " is currently not available for booking");
        }

        // Backend recomputes the price from scratch — the client-supplied
        // totalPrice/discountAmount are never trusted, since either could be
        // tampered with to book at an arbitrary price.
        double subtotal = nightlyRate * nights * numberOfRooms;
        double tax = subtotal * TAX_RATE;
        double baseTotal = subtotal + tax;

        double discountAmount = 0.0;
        String couponCode = booking.getCouponCode();
        if (couponCode != null && !couponCode.isBlank()) {
            Map<String, Object> validation = couponService.validateCoupon(couponCode, baseTotal);
            if (Boolean.TRUE.equals(validation.get("valid"))) {
                discountAmount = (Double) validation.get("discountAmount");
            } else {
                // The coupon the client says was applied is no longer valid
                // (expired, exhausted, or amount-based rules changed) —
                // fail the booking rather than silently charging full price
                // for what the user believed was a discounted stay.
                throw new IllegalArgumentException(
                        String.valueOf(validation.getOrDefault("message", "Coupon is no longer valid")));
            }
        }

        double finalTotal = Math.max(0, baseTotal - discountAmount);

        booking.setHotel(hotel);
        booking.setRoomType(roomType);
        booking.setNumberOfRooms(numberOfRooms);
        booking.setTotalPrice(finalTotal);
        booking.setDiscountAmount(discountAmount);
        if (booking.getBookingStatus() == null || booking.getBookingStatus().isBlank()) {
            booking.setBookingStatus("PENDING");
        }
        booking.setCreatedAt(LocalDateTime.now());
        return bookingRepository.save(booking);
    }

    private int sumOrZero(Integer v) {
        return v != null ? v : 0;
    }

    @Override
    public int getAvailableRooms(Long roomTypeId, LocalDate checkIn, LocalDate checkOut) {
        RoomType roomType = roomTypeRepository.findById(roomTypeId)
                .orElseThrow(() -> new ResourceNotFoundException("Room type not found with id: " + roomTypeId));
        int booked = sumOrZero(bookingRepository.sumBookedRoomsForRoomType(roomTypeId, checkIn, checkOut));
        int total = roomType.getTotalRooms() != null ? roomType.getTotalRooms() : 1;
        return Math.max(0, total - booked);
    }

    @Override
    public List<Booking> getAllBookings() {
        return bookingRepository.findAll();
    }

    @Override
    public Optional<Booking> getBookingById(Long id) {
        return bookingRepository.findById(id);
    }

    @Override
    public List<Booking> getBookingsByCustomerEmail(String email) {
        return bookingRepository.findByUserEmail(email);
    }

    @Override
    public void deleteBooking(Long id) {
        if (!bookingRepository.existsById(id)) {
            throw new ResourceNotFoundException("Booking not found with id: " + id);
        }
        bookingRepository.deleteById(id);
    }

    @Override
    @Transactional
    public Booking updateBooking(Long id, Booking booking) {
        Booking existing = bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id: " + id));

        String requestedStatus = booking.getBookingStatus();
        boolean justConfirmed = !"CONFIRMED".equals(existing.getBookingStatus()) && "CONFIRMED".equals(requestedStatus);

        if (justConfirmed) {
            // A booking may only move to CONFIRMED once a real successful
            // payment exists for it — this is the one place that actually
            // matters: without this check, PUT /bookings/{id} could be used
            // to confirm a booking (and, before this fix, even overwrite its
            // price) without ever paying. All other fields still update
            // normally below regardless of status.
            Payment payment = paymentRepository.findByBookingId(id).orElse(null);
            if (payment == null || !"SUCCESS".equals(payment.getPaymentStatus())) {
                throw new IllegalStateException("Cannot confirm a booking without a successful payment on record");
            }
        } else {
            // Dates/guests can still be edited pre-payment, but price is
            // never taken from the client — only recalculation via
            // modifyBooking() (or the initial saveBooking()) changes it.
            if (booking.getCheckInDate() != null) existing.setCheckInDate(booking.getCheckInDate());
            if (booking.getCheckOutDate() != null) existing.setCheckOutDate(booking.getCheckOutDate());
            if (booking.getGuests() != null) existing.setGuests(booking.getGuests());
        }

        if (requestedStatus != null && !requestedStatus.isBlank()) {
            existing.setBookingStatus(requestedStatus);
        }

        Booking saved = bookingRepository.save(existing);

        if (justConfirmed && saved.getUser() != null && saved.getUser().getEmail() != null && saved.getHotel() != null) {
            emailService.sendBookingConfirmationEmail(
                    saved.getUser().getEmail(), saved.getHotel().getHotelName(),
                    String.valueOf(saved.getCheckInDate()), String.valueOf(saved.getCheckOutDate()), saved.getTotalPrice());
            notificationService.notify(saved.getUser().getEmail(), "Booking Confirmed",
                    "Your booking at " + saved.getHotel().getHotelName() + " is confirmed.", "BOOKING");
        }

        return saved;
    }

    @Override
    public Booking cancelBooking(Long id, String reason) {
        Booking existing = bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id: " + id));

        if ("CANCELLED".equals(existing.getBookingStatus())) {
            return existing;
        }

        existing.setBookingStatus("CANCELLED");
        existing.setCancelledAt(LocalDateTime.now());
        existing.setCancellationReason(reason);

        Booking saved = bookingRepository.save(existing);

        // Attempt a refund if this booking was paid via Razorpay. Never lets
        // a refund failure block the cancellation itself — the booking is
        // already cancelled above regardless of refund outcome.
        Double refundAmount = null;
        try {
            Optional<Payment> paymentOpt = paymentRepository.findByBookingId(id);
            if (paymentOpt.isPresent()) {
                Payment payment = paymentOpt.get();
                if (payment.getRazorpayPaymentId() != null && "SUCCESS".equals(payment.getPaymentStatus())) {
                    refundAmount = saved.getTotalPrice();
                    String refundId = razorpayService.refundPayment(payment.getRazorpayPaymentId(), refundAmount);
                    if (refundId != null) {
                        payment.setRefundStatus("PROCESSED");
                        payment.setRefundId(refundId);
                        payment.setRefundAmount(refundAmount);
                    } else {
                        payment.setRefundStatus(razorpayService.isConfigured() ? "FAILED" : "NOT_CONFIGURED");
                    }
                    paymentRepository.save(payment);
                }
            }
        } catch (Exception ex) {
            // Refund is best-effort; cancellation already succeeded above.
            org.slf4j.LoggerFactory.getLogger(BookingServiceImpl.class)
                    .error("Refund failed for booking {}: {}", id, ex.getMessage(), ex);
        }

        if (saved.getUser() != null && saved.getUser().getEmail() != null && saved.getHotel() != null) {
            emailService.sendCancellationEmail(saved.getUser().getEmail(), saved.getHotel().getHotelName(), refundAmount);
            notificationService.notify(saved.getUser().getEmail(), "Booking Cancelled",
                    "Your booking at " + saved.getHotel().getHotelName() + " has been cancelled.", "CANCELLATION");
        }

        return saved;
    }

    @Override
    @Transactional
    public Booking approveBooking(Long id) {
        Booking existing = bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id: " + id));

        // Pre-existing rows created before this field existed read back as
        // null, not "PENDING" — treat null the same as PENDING everywhere.
        String currentAdminStatus = existing.getAdminStatus() == null ? "PENDING" : existing.getAdminStatus();
        if ("APPROVED".equals(currentAdminStatus)) {
            throw new IllegalStateException("Booking #" + id + " is already approved");
        }
        if ("REJECTED".equals(currentAdminStatus)) {
            throw new IllegalStateException("Booking #" + id + " was already rejected and cannot be approved");
        }

        existing.setAdminStatus("APPROVED");
        // An admin-approved booking is treated as confirmed (per business
        // requirement) regardless of the payment-gated CONFIRMED transition
        // used by the public updateBooking() endpoint above — this action is
        // ADMIN-only and PreAuthorize-protected, so it doesn't reopen the
        // "confirm without paying" gap that check exists to close.
        if (!"CANCELLED".equals(existing.getBookingStatus()) && !"COMPLETED".equals(existing.getBookingStatus())) {
            existing.setBookingStatus("CONFIRMED");
        }

        Booking saved = bookingRepository.save(existing);

        if (saved.getUser() != null && saved.getUser().getEmail() != null && saved.getHotel() != null) {
            notificationService.notify(saved.getUser().getEmail(), "Booking Approved",
                    "Your booking at " + saved.getHotel().getHotelName() + " has been approved by the admin.", "BOOKING");
            emailService.sendBookingConfirmationEmail(
                    saved.getUser().getEmail(), saved.getHotel().getHotelName(),
                    String.valueOf(saved.getCheckInDate()), String.valueOf(saved.getCheckOutDate()), saved.getTotalPrice());
        }

        return saved;
    }

    @Override
    @Transactional
    public Booking rejectBooking(Long id, String reason) {
        Booking existing = bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id: " + id));

        String currentAdminStatus = existing.getAdminStatus() == null ? "PENDING" : existing.getAdminStatus();
        if ("REJECTED".equals(currentAdminStatus)) {
            throw new IllegalStateException("Booking #" + id + " is already rejected");
        }
        if ("APPROVED".equals(currentAdminStatus)) {
            throw new IllegalStateException("Booking #" + id + " was already approved and cannot be rejected");
        }

        existing.setAdminStatus("REJECTED");
        Booking saved = bookingRepository.save(existing);

        // A rejected booking must never be treated as confirmed — cancel it
        // through the existing cancelBooking() flow so any payment already
        // made is refunded the same way a customer cancellation is (same
        // pattern already used by OwnerController#rejectBooking).
        saved = cancelBooking(id, reason != null && !reason.isBlank() ? reason : "Rejected by admin");
        saved.setAdminStatus("REJECTED");
        saved = bookingRepository.save(saved);

        if (saved.getUser() != null && saved.getUser().getEmail() != null && saved.getHotel() != null) {
            notificationService.notify(saved.getUser().getEmail(), "Booking Rejected",
                    "Your booking at " + saved.getHotel().getHotelName() + " was rejected by the admin.", "BOOKING");
        }

        return saved;
    }

    @Override
    @Transactional
    public Booking modifyBooking(Long id, LocalDate checkIn, LocalDate checkOut, Integer guests) {
        Booking existing = bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id: " + id));

        if ("CANCELLED".equals(existing.getBookingStatus())) {
            throw new IllegalStateException("Cannot modify a cancelled booking");
        }

        LocalDate newCheckIn = checkIn != null ? checkIn : existing.getCheckInDate();
        LocalDate newCheckOut = checkOut != null ? checkOut : existing.getCheckOutDate();
        if (newCheckIn != null && newCheckOut != null && !newCheckOut.isAfter(newCheckIn)) {
            throw new IllegalArgumentException("Check-out date must be after check-in date");
        }

        // Changing dates changes which nights this booking's rooms hold —
        // re-check availability for the NEW dates before committing, same
        // as at creation time (excluding this booking's own existing hold).
        if ((checkIn != null || checkOut != null) && existing.getRoomType() != null) {
            int alreadyBooked = sumOrZero(bookingRepository.sumBookedRoomsForRoomTypeExcluding(
                    existing.getRoomType().getId(), existing.getId(), newCheckIn, newCheckOut));
            int total = existing.getRoomType().getTotalRooms() != null ? existing.getRoomType().getTotalRooms() : 1;
            int available = total - alreadyBooked;
            int needed = existing.getNumberOfRooms() != null ? existing.getNumberOfRooms() : 1;
            if (needed > available) {
                throw new RoomsNotAvailableException(
                        "Only " + Math.max(available, 0) + " room(s) available for the new dates");
            }
        }

        existing.setCheckInDate(newCheckIn);
        existing.setCheckOutDate(newCheckOut);
        if (guests != null) existing.setGuests(guests);

        // recalculate price based on the real per-night rate, not a rate
        // implied from the previous total (which could drift/be manipulated)
        if (existing.getCheckInDate() != null && existing.getCheckOutDate() != null && existing.getHotel() != null) {
            long nights = Math.max(1, ChronoUnit.DAYS.between(existing.getCheckInDate(), existing.getCheckOutDate()));
            int numberOfRooms = existing.getNumberOfRooms() != null ? existing.getNumberOfRooms() : 1;
            double nightlyRate = existing.getRoomType() != null
                    ? existing.getRoomType().getPricePerNight()
                    : existing.getHotel().getPricePerNight();
            double subtotal = nightlyRate * nights * numberOfRooms;
            double tax = subtotal * TAX_RATE;
            existing.setTotalPrice(Math.max(0, subtotal + tax - existing.getDiscountAmount()));
        }

        existing.setBookingStatus("MODIFIED");

        return bookingRepository.save(existing);
    }
}
