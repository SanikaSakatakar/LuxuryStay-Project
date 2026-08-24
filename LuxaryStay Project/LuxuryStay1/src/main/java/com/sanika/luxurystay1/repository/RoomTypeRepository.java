package com.sanika.luxurystay1.repository;

import com.sanika.luxurystay1.entity.RoomType;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface RoomTypeRepository extends JpaRepository<RoomType, Long> {

    List<RoomType> findByHotelId(Long hotelId);

    List<RoomType> findByHotelIdAndAvailable(Long hotelId, boolean available);

    // Row-level lock while we check-then-book, so two concurrent requests
    // for the last room of the same type can't both read "1 available" and
    // both succeed — the second waits until the first transaction commits
    // (or rolls back), then re-checks against the now-updated booking count.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT rt FROM RoomType rt WHERE rt.id = :id")
    Optional<RoomType> findByIdForUpdate(@Param("id") Long id);
}
