package com.sanika.luxurystay1.seed;

import com.sanika.luxurystay1.entity.Hotel;
import com.sanika.luxurystay1.entity.Role;
import com.sanika.luxurystay1.entity.User;
import com.sanika.luxurystay1.repository.HotelRepository;
import com.sanika.luxurystay1.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Random;

@Component
public class DataSeeder implements CommandLineRunner {

    private final HotelRepository hotelRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.seed.admin-email:admin@luxurystay.com}")
    private String adminEmail;

    @Value("${app.seed.admin-password:Admin@123}")
    private String adminPassword;

    // ==========================================
    // REAL HD LUXURY HOTEL IMAGES
    // ==========================================
    private static final String[] REAL_HOTEL_IMAGES = {

            "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1400&q=90",

            "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1400&q=90",

            "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1400&q=90",

            "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1400&q=90",

            "https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=1400&q=90",

            "https://images.unsplash.com/photo-1445019980597-93fa8acb246c?auto=format&fit=crop&w=1400&q=90",

            "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1400&q=90",

            "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1400&q=90",

            "https://images.unsplash.com/photo-1601918774946-25832a4be0d6?auto=format&fit=crop&w=1400&q=90",

            "https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1400&q=90",

            "https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1400&q=90",

            "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1400&q=90"
    };

    private static final String[] CITIES = {
            "Pune", "Mumbai", "Goa", "Delhi", "Bangalore",
            "Hyderabad", "Jaipur", "Chennai", "Nagpur", "Nashik"
    };

    private static final String[] CATEGORIES = {
            "BUDGET", "LUXURY", "RESORT", "VILLA",
            "BEACH", "FAMILY", "BUSINESS"
    };

    private static final String[] NAME_PREFIXES = {
            "The Grand", "Royal", "Sunset", "Golden", "Emerald",
            "Regal", "Silver", "Blue Lagoon", "Palm", "Heritage",
            "Skyline", "Orchid", "Crescent", "Imperial", "Coral",
            "Maple", "Zenith", "Amber", "Lotus", "Pearl",
            "Ivory", "Marigold", "Whispering Pines", "Azure",
            "Cinnamon", "Moonstone", "Cascade", "Windsor",
            "Harborview", "Meridian"
    };

    private static final String[] NAME_SUFFIXES = {
            "Palace", "Residency", "Suites", "Resort", "Inn",
            "Retreat", "Towers", "Grand Hotel", "Villas", "Plaza",
            "Manor", "Courtyard", "Lodge", "House", "Gardens"
    };

    private static final String[] AMENITY_POOL = {
            "Free WiFi", "Swimming Pool", "Spa", "Gym",
            "Free Parking", "Restaurant", "Sea View", "Pet Friendly",
            "Breakfast Included", "AC Rooms", "Family Friendly", "Bar"
    };

    private static final Random RANDOM = new Random(42);

    public DataSeeder(
            HotelRepository hotelRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.hotelRepository = hotelRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {

        seedDefaultAdmin();

        // IMPORTANT:
        // Replace ALL old SVG/cartoon images with real HD hotel images
        updateAllHotelImages();

        // Add demo hotels if database has less than 40 hotels
        seedHotels();
    }

    private void seedDefaultAdmin() {

        if (userRepository.findByEmail(adminEmail).isPresent()) {
            return;
        }

        User admin = new User();
        admin.setFullName("LuxuryStay Admin");
        admin.setEmail(adminEmail);
        admin.setPassword(passwordEncoder.encode(adminPassword));
        admin.setRole(Role.ADMIN);
        admin.setEmailVerified(true);

        userRepository.save(admin);
    }

    // ==========================================
    // UPDATE OLD HOTELS WITH REAL HD IMAGES
    // ==========================================
    private void updateAllHotelImages() {

        List<Hotel> hotels = hotelRepository.findAll();

        if (hotels.isEmpty()) {
            return;
        }

        int hotelIndex = 0;

        for (Hotel hotel : hotels) {

            List<String> gallery = new ArrayList<>();

            for (int g = 0; g < 4; g++) {

                int imageIndex =
                        (hotelIndex + g) % REAL_HOTEL_IMAGES.length;

                gallery.add(REAL_HOTEL_IMAGES[imageIndex]);
            }

            hotel.setImageUrl(gallery.get(0));
            hotel.setImageUrls(String.join(",", gallery));

            hotelIndex++;
        }

        hotelRepository.saveAll(hotels);

        System.out.println(
                "Successfully updated old hotels with real HD images!"
        );
    }

    // ==========================================
    // SEED NEW HOTELS
    // ==========================================
    private void seedHotels() {

        if (hotelRepository.count() >= 40) {
            return;
        }

        List<Hotel> hotels = new ArrayList<>();
        int index = 0;

        List<String> namePool = new ArrayList<>();

        for (String prefix : NAME_PREFIXES) {
            for (String suffix : NAME_SUFFIXES) {
                namePool.add(prefix + " " + suffix);
            }
        }

        Collections.shuffle(namePool, RANDOM);
        int nameCursor = 0;

        for (String city : CITIES) {

            int countForCity = 5 + RANDOM.nextInt(3);

            for (int i = 0; i < countForCity; i++) {

                index++;

                String category =
                        CATEGORIES[RANDOM.nextInt(CATEGORIES.length)];

                String name =
                        namePool.get(nameCursor++ % namePool.size());

                double basePrice = switch (category) {

                    case "LUXURY", "RESORT" ->
                            8000 + RANDOM.nextInt(12000);

                    case "VILLA", "BEACH" ->
                            6000 + RANDOM.nextInt(9000);

                    case "BUSINESS" ->
                            4000 + RANDOM.nextInt(6000);

                    default ->
                            1500 + RANDOM.nextInt(3500);
                };

                Hotel hotel = new Hotel();

                hotel.setHotelName(name);
                hotel.setCity(city);
                hotel.setAddress(name + " Road, " + city);
                hotel.setPricePerNight(basePrice);

                hotel.setRating(
                        Math.round(
                                (3.0 + RANDOM.nextDouble() * 2.0) * 10.0
                        ) / 10.0
                );

                hotel.setDescription(
                        "A beautiful " + category.toLowerCase()
                                + " stay in the heart of " + city
                                + ", offering a luxurious, comfortable and memorable "
                                + "experience for every guest."
                );

                // ==========================================
                // REAL HD IMAGE GALLERY
                // ==========================================
                List<String> gallery = new ArrayList<>();

                for (int g = 0; g < 4; g++) {

                    int imageIndex =
                            (index + g) % REAL_HOTEL_IMAGES.length;

                    gallery.add(REAL_HOTEL_IMAGES[imageIndex]);
                }

                hotel.setImageUrl(gallery.get(0));
                hotel.setImageUrls(String.join(",", gallery));

                hotel.setAvailable(true);
                hotel.setAmenities(randomAmenities());
                hotel.setCategory(category);
                hotel.setDiscountPercent(RANDOM.nextInt(4) * 5);
                hotel.setAvailableRooms(5 + RANDOM.nextInt(20));
                hotel.setApproved(true);

                hotels.add(hotel);
            }
        }

        hotelRepository.saveAll(hotels);

        System.out.println("New demo hotels seeded successfully!");
    }

    private String randomAmenities() {

        List<String> pool =
                new ArrayList<>(List.of(AMENITY_POOL));

        Collections.shuffle(pool, RANDOM);

        int count = 4 + RANDOM.nextInt(4);

        return String.join(
                ",",
                pool.subList(0, count)
        );
    }
}