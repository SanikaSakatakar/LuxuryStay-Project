package com.sanika.luxurystay1.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

// Real multipart file upload — no external service/API key needed. Files
// are written to app.upload.dir (default ./uploads) and served back at
// /uploads/** (see WebConfig). Used for hotel photos, room type photos and
// review photos.
@RestController
@RequestMapping("/api/uploads")
@CrossOrigin(origins = "*")
public class FileUploadController {

    @Value("${app.upload.dir:uploads}")
    private String uploadDir;

    private static final List<String> ALLOWED_TYPES = List.of("image/jpeg", "image/png", "image/webp", "image/gif");

    @PreAuthorize("isAuthenticated()")
    @PostMapping("/image")
    public ResponseEntity<Map<String, String>> uploadImage(@RequestParam("file") MultipartFile file) {
        if (file.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "No file received"));
        }
        if (!ALLOWED_TYPES.contains(file.getContentType())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Only JPEG/PNG/WEBP/GIF images are allowed"));
        }

        try {
            Path dir = Paths.get(uploadDir);
            Files.createDirectories(dir);

            String ext = switch (file.getContentType()) {
                case "image/png" -> ".png";
                case "image/webp" -> ".webp";
                case "image/gif" -> ".gif";
                default -> ".jpg";
            };
            String filename = UUID.randomUUID() + ext;
            Path target = dir.resolve(filename);
            Files.copy(file.getInputStream(), target);

            return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("url", "/uploads/" + filename));
        } catch (IOException e) {
            return ResponseEntity.internalServerError().body(Map.of("message", "Could not save file: " + e.getMessage()));
        }
    }

    @PreAuthorize("isAuthenticated()")
    @PostMapping("/images")
    public ResponseEntity<Map<String, List<String>>> uploadImages(@RequestParam("files") List<MultipartFile> files) {
        try {
            Path dir = Paths.get(uploadDir);
            Files.createDirectories(dir);

            List<String> urls = files.stream().map(file -> {
                try {
                    String ext = switch (file.getContentType()) {
                        case "image/png" -> ".png";
                        case "image/webp" -> ".webp";
                        case "image/gif" -> ".gif";
                        default -> ".jpg";
                    };
                    String filename = UUID.randomUUID() + ext;
                    Files.copy(file.getInputStream(), dir.resolve(filename));
                    return "/uploads/" + filename;
                } catch (IOException e) {
                    throw new RuntimeException(e);
                }
            }).collect(Collectors.toList());

            return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("urls", urls));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("urls", List.of()));
        }
    }
}
