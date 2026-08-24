package com.sanika.luxurystay1.service;

import com.sanika.luxurystay1.entity.Role;
import com.sanika.luxurystay1.entity.User;
import com.sanika.luxurystay1.exception.ResourceNotFoundException;
import com.sanika.luxurystay1.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    // Register User
    public User registerUser(User user) {

        if (userRepository.existsByEmail(user.getEmail())) {
            throw new IllegalArgumentException("An account with this email already exists");
        }

        // Self-registration must never be able to grant elevated roles —
        // ADMIN/OWNER can only be assigned by an existing admin (see
        // UserController's PUT /{id}/role). Ignore anything the client
        // sent in the "role" field entirely.
        user.setRole(Role.USER);

        user.setPassword(passwordEncoder.encode(user.getPassword()));

        return userRepository.save(user);
    }

    // Login User
    public boolean loginUser(String email, String password) {

        Optional<User> user = userRepository.findByEmail(email);

        if (user.isPresent()) {
            User existingUser = user.get();
            return passwordEncoder.matches(password, existingUser.getPassword());
        }

        return false;
    }

    public User getByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("No user found with email: " + email));
    }

    public User updateProfile(String email, User updates) {
        User user = getByEmail(email);

        if (updates.getFullName() != null && !updates.getFullName().isBlank()) {
            user.setFullName(updates.getFullName());
        }
        if (updates.getPhone() != null) {
            user.setPhone(updates.getPhone());
        }
        if (updates.getAddress() != null) {
            user.setAddress(updates.getAddress());
        }

        return userRepository.save(user);
    }

    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    public User markEmailVerified(String email) {
        User user = getByEmail(email);
        user.setEmailVerified(true);
        return userRepository.save(user);
    }

    public User setBlocked(Long id, boolean blocked) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new com.sanika.luxurystay1.exception.ResourceNotFoundException("User not found with id: " + id));
        user.setBlocked(blocked);
        return userRepository.save(user);
    }

    public User setRole(Long id, Role role) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new com.sanika.luxurystay1.exception.ResourceNotFoundException("User not found with id: " + id));
        user.setRole(role);
        return userRepository.save(user);
    }

    public void deleteUser(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));

        if (user.getRole() == Role.ADMIN) {
            throw new IllegalArgumentException("Admin accounts cannot be deleted from here");
        }

        userRepository.deleteById(id);
    }

    // Forgot Password — generates a short-lived token. Until a real mail
    // provider (e.g. JavaMailSender) is wired in, the token is returned in
    // the API response for demo/testing instead of emailed.
    public String createPasswordResetToken(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("No account found with email: " + email));

        String token = UUID.randomUUID().toString();
        user.setResetToken(token);
        user.setResetTokenExpiry(LocalDateTime.now().plusMinutes(30));
        userRepository.save(user);

        return token;
    }

    // Reset Password using token issued above
    public void resetPassword(String token, String newPassword) {
        User user = userRepository.findAll().stream()
                .filter(u -> token.equals(u.getResetToken()))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Invalid or expired reset token"));

        if (user.getResetTokenExpiry() == null || user.getResetTokenExpiry().isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException("Reset token has expired, please request a new one");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        user.setResetToken(null);
        user.setResetTokenExpiry(null);
        userRepository.save(user);
    }

    // Change Password (logged-in user, knows current password)
    public void changePassword(String email, String currentPassword, String newPassword) {
        User user = getByEmail(email);

        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new IllegalArgumentException("Current password is incorrect");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }
}
