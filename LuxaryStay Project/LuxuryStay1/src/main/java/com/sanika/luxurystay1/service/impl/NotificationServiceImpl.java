package com.sanika.luxurystay1.service.impl;

import com.sanika.luxurystay1.entity.Notification;
import com.sanika.luxurystay1.repository.NotificationRepository;
import com.sanika.luxurystay1.repository.UserRepository;
import com.sanika.luxurystay1.service.NotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class NotificationServiceImpl implements NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationServiceImpl.class);

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private UserRepository userRepository;

    @Override
    // ROOT CAUSE of "Transaction silently rolled back because it has been
    // marked as rollback-only" on payment/booking-confirm: this method is
    // called from inside other services' @Transactional methods (e.g.
    // BookingServiceImpl#updateBooking right after a payment is confirmed).
    // Without REQUIRES_NEW, notificationRepository.save() below runs as
    // part of THAT SAME ongoing transaction. If it throws (as it did while
    // the notifications table didn't exist — see Notification.java), the
    // surrounding transaction gets marked rollback-only by Spring's
    // transaction interceptor the instant the exception is thrown — before
    // it ever reaches the try/catch below. Catching it here only stops the
    // exception from propagating; it does NOT un-mark the transaction, so
    // the caller's method finishes normally but then fails to commit with
    // exactly the "silently rolled back" error. REQUIRES_NEW gives this its
    // own independent transaction/connection, so a notification failure can
    // only ever roll back the notification itself — never the booking or
    // payment that triggered it, which is what the comment below always
    // intended.
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void notify(String userEmail, String title, String message, String type) {
        // Best-effort — a notification failing to save should never break
        // the booking/payment/coupon flow that triggered it. Logged (not
        // swallowed silently) so a real, ongoing problem is still visible.
        try {
            userRepository.findByEmail(userEmail).ifPresent(user -> {
                Notification n = new Notification();
                n.setUser(user);
                n.setTitle(title);
                n.setMessage(message);
                n.setType(type);
                notificationRepository.save(n);
            });
        } catch (Exception ex) {
            log.error("Failed to save notification for {} ({}): {}", userEmail, type, ex.getMessage(), ex);
        }
    }

    @Override
    public List<Notification> getAllForAdmin() {
        List<Notification> all = notificationRepository.findAll();
        all.sort((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt()));
        return all;
    }

    @Override
    public void broadcast(String title, String message, String type) {
        userRepository.findAll().forEach(user -> {
            try {
                Notification n = new Notification();
                n.setUser(user);
                n.setTitle(title);
                n.setMessage(message);
                n.setType(type);
                notificationRepository.save(n);
            } catch (Exception ex) {
                log.error("Broadcast notification failed for {}: {}", user.getEmail(), ex.getMessage(), ex);
            }
        });
    }

    @Override
    public List<Notification> getForUser(String email) {
        return notificationRepository.findByUserEmailOrderByCreatedAtDesc(email);
    }

    @Override
    public long unreadCount(String email) {
        return notificationRepository.countByUserEmailAndReadFalse(email);
    }

    @Override
    public void markRead(Long id, String requesterEmail) {
        notificationRepository.findById(id).ifPresent(n -> {
            // A notification belongs to whoever it was sent to — don't let
            // another logged-in user mark it read (or even learn it exists)
            // by guessing its id.
            if (n.getUser() == null || n.getUser().getEmail() == null
                    || !n.getUser().getEmail().equalsIgnoreCase(requesterEmail)) {
                throw new org.springframework.security.access.AccessDeniedException(
                        "You do not have access to this notification");
            }
            n.setRead(true);
            notificationRepository.save(n);
        });
    }

    @Override
    public void markAllRead(String email) {
        List<Notification> all = notificationRepository.findByUserEmailOrderByCreatedAtDesc(email);
        all.forEach(n -> n.setRead(true));
        notificationRepository.saveAll(all);
    }
}
