package com.sanika.luxurystay1.config;

import com.sanika.luxurystay1.security.JwtAuthenticationEntryPoint;
import com.sanika.luxurystay1.security.JwtFilter;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;

import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;


@Configuration
@EnableMethodSecurity
public class SecurityConfig {


    @Autowired
    private JwtFilter jwtFilter;


    @Autowired
    private JwtAuthenticationEntryPoint jwtAuthenticationEntryPoint;

    // Comma-separated list of allowed frontend origins. Defaults to the
    // Vite dev server so `npm run dev` talks to the backend out of the box;
    // override with CORS_ALLOWED_ORIGINS for prod/staging.
    @Value("${app.cors.allowed-origins:http://localhost:5173}")
    private String allowedOrigins;



    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {


        http
                .csrf(csrf -> csrf.disable())

                // Without this, Spring Security never installs a CorsFilter,
                // so cross-origin preflight (OPTIONS) requests from the
                // React dev server on a different port get rejected before
                // they ever reach a controller — every authenticated call
                // (bookings, payments, admin, owner, wishlist, etc.) would
                // fail in the browser with a CORS error even though the
                // API itself works fine (e.g. via Postman/Swagger).
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))


                .authorizeHttpRequests(auth -> auth

                        // Preflight requests never carry the JWT/Authorization
                        // header, so they must always be allowed through —
                        // the actual request right after it still enforces
                        // auth normally.
                        .requestMatchers(HttpMethod.OPTIONS, "/**")
                        .permitAll()

                        .requestMatchers(
                                "/api/auth/**",
                                "/api/users/register",
                                "/api/users/login",
                                "/api/users/send-otp",
                                "/api/users/verify-otp",
                                "/swagger-ui/**",
                                "/swagger-ui.html",
                                "/v3/api-docs/**",
                                "/api-docs/**"
                        )
                        .permitAll()

                        // Browsing hotels and reading reviews doesn't require login;
                        // booking, reviewing, and admin actions still do (enforced via
                        // @PreAuthorize on those controller methods).
                        .requestMatchers(org.springframework.http.HttpMethod.GET,
                                "/api/hotels/**",
                                "/api/reviews/**",
                                "/api/room-types/**",
                                "/api/bookings/availability"
                        )
                        .permitAll()

                        // AI chatbot answers general hotel/FAQ questions without requiring login
                        .requestMatchers("/api/chatbot/**")
                        .permitAll()

                        // Serving uploaded hotel/room photos, the bundled
                        // local demo-hotel illustrations (see WebConfig /
                        // src/main/resources/static/hotel-images —
                        // ROOT CAUSE of every hotel card showing "Image
                        // unavailable": this path wasn't in the permit list,
                        // so <img> tags — which never send an Authorization
                        // header — got a 401 on every request here and fell
                        // back to the placeholder), and checking whether
                        // Razorpay is configured, doesn't need auth either.
                        .requestMatchers("/uploads/**", "/hotel-images/**", "/api/payments/razorpay/status")
                        .permitAll()

                        .anyRequest()
                        .authenticated()
                )


                .exceptionHandling(ex ->
                        ex.authenticationEntryPoint(jwtAuthenticationEntryPoint)
                )


                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )


                .httpBasic(Customizer.withDefaults());



        http.addFilterBefore(
                jwtFilter,
                UsernamePasswordAuthenticationFilter.class
        );


        return http.build();

    }


    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        List<String> origins = Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(o -> !o.isEmpty())
                .toList();
        configuration.setAllowedOrigins(origins);
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setExposedHeaders(List.of("Content-Disposition"));
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }



    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration configuration
    ) throws Exception {


        return configuration.getAuthenticationManager();

    }



    // BCrypt Password Encoder Bean
    @Bean
    public PasswordEncoder passwordEncoder(){


        return new BCryptPasswordEncoder();

    }


}