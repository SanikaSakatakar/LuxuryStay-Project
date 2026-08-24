package com.sanika.luxurystay1.controller;

import com.sanika.luxurystay1.entity.Role;
import com.sanika.luxurystay1.entity.RoomType;
import com.sanika.luxurystay1.entity.User;
import com.sanika.luxurystay1.exception.ResourceNotFoundException;
import com.sanika.luxurystay1.service.RoomTypeService;
import com.sanika.luxurystay1.service.UserService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/room-types")
@CrossOrigin(origins = "*")
public class RoomTypeController {

    @Autowired
    private RoomTypeService roomTypeService;

    @Autowired
    private UserService userService;

    // A hotel OWNER may manage room types only for hotels THEY own — ADMIN
    // can manage any. Mirrors the ownership pattern used for hotels/bookings.
    private void assertCanManage(RoomType roomType, Principal principal) {
        User current = userService.getByEmail(principal.getName());
        if (current.getRole() == Role.ADMIN) return;
        boolean ownsHotel = roomType.getHotel() != null && roomType.getHotel().getOwner() != null
                && roomType.getHotel().getOwner().getEmail() != null
                && roomType.getHotel().getOwner().getEmail().equalsIgnoreCase(current.getEmail());
        if (current.getRole() != Role.OWNER || !ownsHotel) {
            throw new AccessDeniedException("You do not have access to this hotel's room types");
        }
    }

    @PreAuthorize("hasAnyRole('ADMIN','OWNER')")
    @PostMapping
    public ResponseEntity<RoomType> createRoomType(@Valid @RequestBody RoomType roomType, Principal principal) {
        assertCanManage(roomType, principal);
        return new ResponseEntity<>(roomTypeService.saveRoomType(roomType), HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<List<RoomType>> getAllRoomTypes() {
        return ResponseEntity.ok(roomTypeService.getAllRoomTypes());
    }

    @GetMapping("/{id}")
    public ResponseEntity<RoomType> getRoomTypeById(@PathVariable Long id) {
        Optional<RoomType> roomType = roomTypeService.getRoomTypeById(id);
        return roomType.map(ResponseEntity::ok).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @GetMapping("/hotel/{hotelId}")
    public ResponseEntity<List<RoomType>> getRoomTypesByHotel(@PathVariable Long hotelId) {
        return ResponseEntity.ok(roomTypeService.getRoomTypesByHotelId(hotelId));
    }

    @PreAuthorize("hasAnyRole('ADMIN','OWNER')")
    @PutMapping("/{id}")
    public ResponseEntity<RoomType> updateRoomType(@PathVariable Long id, @Valid @RequestBody RoomType roomType, Principal principal) {
        RoomType existing = roomTypeService.getRoomTypeById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Room type not found with id: " + id));
        assertCanManage(existing, principal);
        return ResponseEntity.ok(roomTypeService.updateRoomType(id, roomType));
    }

    @PreAuthorize("hasAnyRole('ADMIN','OWNER')")
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteRoomType(@PathVariable Long id, Principal principal) {
        RoomType existing = roomTypeService.getRoomTypeById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Room type not found with id: " + id));
        assertCanManage(existing, principal);
        roomTypeService.deleteRoomType(id);
        return ResponseEntity.ok("Room Type Deleted Successfully");
    }
}
