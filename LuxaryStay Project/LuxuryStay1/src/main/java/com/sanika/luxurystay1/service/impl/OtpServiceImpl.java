package com.sanika.luxurystay1.service.impl;

import com.sanika.luxurystay1.entity.OtpVerification;
import com.sanika.luxurystay1.repository.OtpVerificationRepository;
import com.sanika.luxurystay1.service.EmailService;
import com.sanika.luxurystay1.service.OtpService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.LocalDateTime;

@Service
public class OtpServiceImpl implements OtpService {

    @Autowired
    private OtpVerificationRepository otpRepository;

    @Autowired
    private EmailService emailService;

    private static final SecureRandom RANDOM = new SecureRandom();

    @Override
    public String generateAndSendOtp(String email, String purpose) {
        String otp = String.format("%06d", RANDOM.nextInt(1_000_000));

        OtpVerification record = new OtpVerification();
        record.setEmail(email);
        record.setOtp(otp);
        record.setPurpose(purpose);
        record.setExpiresAt(LocalDateTime.now().plusMinutes(10));
        otpRepository.save(record);

        emailService.sendOtpEmail(email, otp, purpose);

        return otp;
    }

    @Override
    public boolean verifyOtp(String email, String otp, String purpose) {
        return otpRepository.findTopByEmailAndPurposeOrderByCreatedAtDesc(email, purpose)
                .filter(rec -> !rec.isVerified())
                .filter(rec -> rec.getOtp().equals(otp))
                .filter(rec -> rec.getExpiresAt().isAfter(LocalDateTime.now()))
                .map(rec -> {
                    rec.setVerified(true);
                    otpRepository.save(rec);
                    return true;
                })
                .orElse(false);
    }
}
