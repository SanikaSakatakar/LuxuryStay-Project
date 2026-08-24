package com.sanika.luxurystay1.service;

import com.sanika.luxurystay1.entity.RoomType;

import java.util.List;
import java.util.Optional;

public interface RoomTypeService {

    RoomType saveRoomType(RoomType roomType);

    List<RoomType> getAllRoomTypes();

    Optional<RoomType> getRoomTypeById(Long id);

    List<RoomType> getRoomTypesByHotelId(Long hotelId);

    RoomType updateRoomType(Long id, RoomType roomType);

    void deleteRoomType(Long id);
}
