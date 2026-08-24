package com.sanika.luxurystay1.controller;

import com.sanika.luxurystay1.entity.Notification;
import com.sanika.luxurystay1.service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@CrossOrigin(origins = "*")
public class NotificationController {

    @Autowired
    private NotificationService notificationService;

    @GetMapping
    public ResponseEntity<List<Notification>> getMyNotifications(Principal principal) {
        return ResponseEntity.ok(notificationService.getForUser(principal.getName()));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Long>> unreadCount(Principal principal) {
        return ResponseEntity.ok(Map.of("count", notificationService.unreadCount(principal.getName())));
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<Void> markRead(@PathVariable Long id, Principal principal) {
        notificationService.markRead(id, principal.getName());
        return ResponseEntity.ok().build();
    }

    @PutMapping("/read-all")
    public ResponseEntity<Void> markAllRead(Principal principal) {
        notificationService.markAllRead(principal.getName());
        return ResponseEntity.ok().build();
    }

    // ADMIN: every notification ever sent, across every user — support/audit view.
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/all")
    public ResponseEntity<List<Notification>> getAllForAdmin() {
        return ResponseEntity.ok(notificationService.getAllForAdmin());
    }

    // ADMIN: send one notification to every registered user (maintenance notice, promo, etc.)
    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/admin/broadcast")
    public ResponseEntity<Map<String, String>> broadcast(@RequestBody Map<String, String> body) {
        String title = body.getOrDefault("title", "Announcement");
        String message = body.getOrDefault("message", "");
        String type = body.getOrDefault("type", "SYSTEM");
        notificationService.broadcast(title, message, type);
        return ResponseEntity.ok(Map.of("status", "sent"));
    }
}
