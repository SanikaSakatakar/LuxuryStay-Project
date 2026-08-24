package com.sanika.luxurystay1.repository;

import com.sanika.luxurystay1.entity.Booking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface BookingRepository extends JpaRepository<Booking, Long> {

    List<Booking> findByUserEmail(String email);

    List<Booking> findByHotelId(Long hotelId);

    List<Booking> findByBookingStatus(String status);

    // ---- Analytics ----

    @Query("SELECT FUNCTION('DATE_FORMAT', b.createdAt, '%Y-%m') as month, SUM(b.totalPrice) " +
           "FROM Booking b WHERE b.bookingStatus <> 'CANCELLED' GROUP BY month ORDER BY month")
    List<Object[]> getMonthlyRevenue();

    @Query("SELECT FUNCTION('YEAR', b.createdAt) as yr, SUM(b.totalPrice) " +
           "FROM Booking b WHERE b.bookingStatus <> 'CANCELLED' GROUP BY yr ORDER BY yr")
    List<Object[]> getYearlyRevenue();

    @Query("SELECT b.hotel.id, b.hotel.hotelName, COUNT(b) as cnt FROM Booking b " +
           "WHERE b.bookingStatus <> 'CANCELLED' GROUP BY b.hotel.id, b.hotel.hotelName ORDER BY cnt DESC")
    List<Object[]> getMostBookedHotels();

    @Query("SELECT b.hotel.id, b.hotel.hotelName, COUNT(b) as cnt FROM Booking b " +
           "WHERE b.bookingStatus <> 'CANCELLED' GROUP BY b.hotel.id, b.hotel.hotelName ORDER BY cnt ASC")
    List<Object[]> getLeastBookedHotels();

    @Query("SELECT COUNT(b) FROM Booking b WHERE b.bookingStatus = 'CANCELLED'")
    long countCancelledBookings();

    // Bookings created before the adminStatus column existed read back as
    // NULL, not "PENDING" — treated as pending here so counts/filters are
    // consistent with BookingServiceImpl's approve/reject logic.
    @Query("SELECT COUNT(b) FROM Booking b WHERE b.adminStatus IS NULL OR b.adminStatus = 'PENDING'")
    long countPendingAdminApproval();

    @Query("SELECT COUNT(b) FROM Booking b WHERE b.adminStatus = 'APPROVED'")
    long countApprovedByAdmin();

    @Query("SELECT COUNT(b) FROM Booking b WHERE b.adminStatus = 'REJECTED'")
    long countRejectedByAdmin();

    List<Booking> findTop10ByOrderByCreatedAtDesc();

    @Query("SELECT b FROM Booking b WHERE b.user.id = :userId ORDER BY b.createdAt DESC")
    List<Booking> findRecentByUser(@Param("userId") Long userId);

    // ---- Date-wise room availability ----
    // Overlap rule: two ranges [checkIn, checkOut) overlap when
    // existing.checkIn < requested.checkOut AND existing.checkOut > requested.checkIn.
    // A checkout same-day as another's check-in is NOT an overlap (standard
    // hotel same-day turnover). CANCELLED bookings never hold inventory.
    @Query("SELECT COALESCE(SUM(b.numberOfRooms), 0) FROM Booking b " +
           "WHERE b.roomType.id = :roomTypeId AND b.bookingStatus <> 'CANCELLED' " +
           "AND b.checkInDate < :checkOutDate AND b.checkOutDate > :checkInDate")
    Integer sumBookedRoomsForRoomType(@Param("roomTypeId") Long roomTypeId,
                                       @Param("checkInDate") LocalDate checkInDate,
                                       @Param("checkOutDate") LocalDate checkOutDate);

    // Same idea for hotel-level bookings that don't specify a room type.
    @Query("SELECT COALESCE(SUM(b.numberOfRooms), 0) FROM Booking b " +
           "WHERE b.hotel.id = :hotelId AND b.roomType IS NULL AND b.bookingStatus <> 'CANCELLED' " +
           "AND b.checkInDate < :checkOutDate AND b.checkOutDate > :checkInDate")
    Integer sumBookedRoomsForHotel(@Param("hotelId") Long hotelId,
                                    @Param("checkInDate") LocalDate checkInDate,
                                    @Param("checkOutDate") LocalDate checkOutDate);

    // Excludes one booking id — used when modifying an existing booking's
    // dates/room count, so it doesn't count its own old reservation against
    // itself when re-checking availability for the new dates.
    @Query("SELECT COALESCE(SUM(b.numberOfRooms), 0) FROM Booking b " +
           "WHERE b.roomType.id = :roomTypeId AND b.id <> :excludeBookingId AND b.bookingStatus <> 'CANCELLED' " +
           "AND b.checkInDate < :checkOutDate AND b.checkOutDate > :checkInDate")
    Integer sumBookedRoomsForRoomTypeExcluding(@Param("roomTypeId") Long roomTypeId,
                                                @Param("excludeBookingId") Long excludeBookingId,
                                                @Param("checkInDate") LocalDate checkInDate,
                                                @Param("checkOutDate") LocalDate checkOutDate);
}
