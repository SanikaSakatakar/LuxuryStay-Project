package com.sanika.luxurystay1.controller;

import com.sanika.luxurystay1.entity.User;
import com.sanika.luxurystay1.service.OtpService;
import com.sanika.luxurystay1.service.UserService;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = "*")
public class UserController {

    @Autowired
    private UserService userService;

    @Autowired
    private OtpService otpService;

    // Register API
    @PostMapping("/register")
    public ResponseEntity<User> registerUser(@RequestBody User user) {

        User savedUser = userService.registerUser(user);
        savedUser.setPassword(null);

        return new ResponseEntity<>(savedUser, HttpStatus.CREATED);
    }

    // Send/resend an OTP for registration verification or password reset
    @PostMapping("/send-otp")
    public ResponseEntity<Map<String, Object>> sendOtp(@RequestBody Map<String, String> body) {
        String email = body.get("email");
        String purpose = body.getOrDefault("purpose", "REGISTRATION");
        String otp = otpService.generateAndSendOtp(email, purpose);
        // OTP is included here ONLY so the flow is fully testable without a
        // real SMTP server configured yet — drop this once MAIL_ENABLED=true.
        return ResponseEntity.ok(Map.of("message", "OTP sent to " + email, "devOtp", otp));
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<Map<String, Object>> verifyOtp(@RequestBody Map<String, String> body) {
        String email = body.get("email");
        String otp = body.get("otp");
        String purpose = body.getOrDefault("purpose", "REGISTRATION");

        boolean valid = otpService.verifyOtp(email, otp, purpose);

        if (valid && "REGISTRATION".equals(purpose)) {
            userService.markEmailVerified(email);
        }

        return ResponseEntity.ok(Map.of("valid", valid, "message", valid ? "Verified successfully" : "Invalid or expired OTP"));
    }

    // Login API (legacy, non-JWT — kept for backward compatibility; prefer /api/auth/login)
    @PostMapping("/login")
    public ResponseEntity<String> loginUser(@RequestBody User user) {

        boolean isValid = userService.loginUser(
                user.getEmail(),
                user.getPassword()
        );

        if (isValid) {
            return new ResponseEntity<>("Login Successful", HttpStatus.OK);
        }

        return new ResponseEntity<>("Invalid Email or Password", HttpStatus.UNAUTHORIZED);
    }

    // GET CURRENT USER PROFILE
    @GetMapping("/me")
    public ResponseEntity<User> getCurrentUser(java.security.Principal principal) {
        User user = userService.getByEmail(principal.getName());
        user.setPassword(null); // never return the password hash to the frontend
        return ResponseEntity.ok(user);
    }

    // UPDATE CURRENT USER PROFILE
    @PutMapping("/me")
    public ResponseEntity<User> updateCurrentUser(@RequestBody User updates, java.security.Principal principal) {
        User updated = userService.updateProfile(principal.getName(), updates);
        updated.setPassword(null); // never return the password hash to the frontend
        return ResponseEntity.ok(updated);
    }

    // ADMIN: LIST ALL USERS
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping
    public ResponseEntity<List<User>> getAllUsers() {
        List<User> users = userService.getAllUsers();
        users.forEach(u -> u.setPassword(null));
        return ResponseEntity.ok(users);
    }

    // ADMIN: DELETE A USER
    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteUser(@PathVariable Long id) {
        userService.deleteUser(id);
        return ResponseEntity.ok("User Deleted Successfully");
    }

    // ADMIN: BLOCK / UNBLOCK A USER
    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{id}/block")
    public ResponseEntity<User> blockUser(@PathVariable Long id) {
        User updated = userService.setBlocked(id, true);
        updated.setPassword(null);
        return ResponseEntity.ok(updated);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{id}/unblock")
    public ResponseEntity<User> unblockUser(@PathVariable Long id) {
        User updated = userService.setBlocked(id, false);
        updated.setPassword(null);
        return ResponseEntity.ok(updated);
    }

    // ADMIN: promote/demote a user's role (e.g. USER -> OWNER)
    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{id}/role")
    public ResponseEntity<User> changeRole(@PathVariable Long id, @RequestBody Map<String, String> body) {
        com.sanika.luxurystay1.entity.Role role = com.sanika.luxurystay1.entity.Role.valueOf(body.get("role"));
        User updated = userService.setRole(id, role);
        updated.setPassword(null);
        return ResponseEntity.ok(updated);
    }
}
