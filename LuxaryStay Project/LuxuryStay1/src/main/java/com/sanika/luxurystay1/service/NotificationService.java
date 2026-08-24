package com.sanika.luxurystay1.service;

import com.sanika.luxurystay1.entity.Notification;

import java.util.List;

public interface NotificationService {

    void notify(String userEmail, String title, String message, String type);

    // ADMIN: view every notification ever sent, across all users (support/audit view).
    List<Notification> getAllForAdmin();

    // ADMIN: send one notification to every registered user at once (e.g. maintenance notice, promo).
    void broadcast(String title, String message, String type);

    List<Notification> getForUser(String email);

    long unreadCount(String email);

    void markRead(Long id, String requesterEmail);

    void markAllRead(String email);
}
