package com.sanika.luxurystay1.controller;

import com.sanika.luxurystay1.dto.*;
import com.sanika.luxurystay1.entity.User;
import com.sanika.luxurystay1.security.JwtUtil;
import com.sanika.luxurystay1.service.UserService;
import com.sanika.luxurystay1.service.impl.CustomUserDetailsService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {

    @Autowired
    private AuthenticationManager authenticationManager;

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private CustomUserDetailsService userDetailsService;

    @Autowired
    private UserService userService;

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@RequestBody LoginRequest request) {

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getEmail(),
                        request.getPassword()
                )
        );

        String token = jwtUtil.generateToken(request.getEmail());
        User user = userService.getByEmail(request.getEmail());

        if (user.isBlocked()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(
                    new LoginResponse(null, "Your account has been blocked by the admin. Contact support.", user.getEmail(), user.getFullName(), user.getRole().name())
            );
        }

        return ResponseEntity.ok(
                new LoginResponse(token, "Login Successful", user.getEmail(), user.getFullName(), user.getRole().name())
        );
    }

    // Forgot Password — issues a reset token. In production this would be
    // emailed via JavaMailSender; for now (no SMTP configured) it's returned
    // directly in the response so the flow is fully testable end-to-end.
    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, String>> forgotPassword(@RequestBody ForgotPasswordRequest request) {

        String token = userService.createPasswordResetToken(request.getEmail());

        Map<String, String> response = new HashMap<>();
        response.put("message", "Password reset token generated. In production this is emailed to the user.");
        response.put("resetToken", token);

        return ResponseEntity.ok(response);
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, String>> resetPassword(@RequestBody ResetPasswordRequest request) {

        userService.resetPassword(request.getToken(), request.getNewPassword());

        Map<String, String> response = new HashMap<>();
        response.put("message", "Password reset successful. Please login with your new password.");

        return ResponseEntity.ok(response);
    }

    @PostMapping("/change-password")
    public ResponseEntity<Map<String, String>> changePassword(
            @RequestBody ChangePasswordRequest request,
            java.security.Principal principal) {

        userService.changePassword(principal.getName(), request.getCurrentPassword(), request.getNewPassword());

        Map<String, String> response = new HashMap<>();
        response.put("message", "Password changed successfully.");

        return ResponseEntity.ok(response);
    }
}
