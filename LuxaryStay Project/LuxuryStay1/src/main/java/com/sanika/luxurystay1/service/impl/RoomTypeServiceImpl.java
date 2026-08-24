package com.sanika.luxurystay1.service.impl;

import com.sanika.luxurystay1.entity.RoomType;
import com.sanika.luxurystay1.exception.ResourceNotFoundException;
import com.sanika.luxurystay1.repository.RoomTypeRepository;
import com.sanika.luxurystay1.service.RoomTypeService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class RoomTypeServiceImpl implements RoomTypeService {

    @Autowired
    private RoomTypeRepository roomTypeRepository;

    @Override
    public RoomType saveRoomType(RoomType roomType) {
        return roomTypeRepository.save(roomType);
    }

    @Override
    public List<RoomType> getAllRoomTypes() {
        return roomTypeRepository.findAll();
    }

    @Override
    public Optional<RoomType> getRoomTypeById(Long id) {
        return roomTypeRepository.findById(id);
    }

    @Override
    public List<RoomType> getRoomTypesByHotelId(Long hotelId) {
        return roomTypeRepository.findByHotelId(hotelId);
    }

    @Override
    public RoomType updateRoomType(Long id, RoomType roomType) {
        RoomType existing = roomTypeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Room type not found with id: " + id));

        existing.setTypeName(roomType.getTypeName());
        existing.setDescription(roomType.getDescription());
        existing.setPricePerNight(roomType.getPricePerNight());
        existing.setCapacity(roomType.getCapacity());
        existing.setTotalRooms(roomType.getTotalRooms());
        existing.setAmenities(roomType.getAmenities());
        existing.setImageUrls(roomType.getImageUrls());
        existing.setAvailable(roomType.isAvailable());

        return roomTypeRepository.save(existing);
    }

    @Override
    public void deleteRoomType(Long id) {
        if (!roomTypeRepository.existsById(id)) {
            throw new ResourceNotFoundException("Room type not found with id: " + id);
        }
        roomTypeRepository.deleteById(id);
    }
}
