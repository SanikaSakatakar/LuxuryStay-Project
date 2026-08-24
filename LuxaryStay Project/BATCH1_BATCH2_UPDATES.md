# LuxuryStay — Batch 1 + Batch 2 Feature Update

This pass adds the following on top of the existing project **without breaking anything already working**.

## Backend (LuxuryStay1)

**New entities/repos/services/controllers**
- `RoomType` — Deluxe / Suite / Executive / Family, images, price, capacity, amenities, availability. Full CRUD at `/api/room-types` (admin write, public read).
- `Coupon` — percentage/flat, min booking amount, max discount cap, validity window, usage limit, offer type (GENERAL/FLASH_SALE/SEASONAL). CRUD at `/api/coupons` (admin), validate/apply at `POST /api/coupons/apply`.
- `AnalyticsController` (`/api/admin/analytics/**`) — summary stats, monthly/yearly revenue, most/least booked hotels, recent bookings, occupancy rate. Admin-only, real SQL aggregation via `BookingRepository`.
- `RecommendationService` — rule-based AI recommendation: scores hotels using a user's booking history, wishlist, inferred budget (avg of past spend × 1.2) and rating preference. Falls back to top-rated hotels for new users. `GET /api/hotels/recommendations/{email}`.
- `ChatbotController` (`/api/chatbot/ask`) — rule-based FAQ + live hotel search assistant (budget/city parsing). No external LLM cost; swap in a real LLM call later if you add an API key.

**Extended existing entities**
- `Booking` — `roomType`, `discountAmount`, `couponCode`, `createdAt`, `cancelledAt`, `cancellationReason`.
- `Review` — `imageUrls`, `likeCount`, `reported`, `verifiedStay`.
- New `Booking` endpoints: `PUT /{id}/cancel`, `PUT /{id}/modify`, `GET /{id}/timeline`, `GET /{id}/invoice` (now includes GST breakup + coupon line).
- New `Review` endpoints: `POST /{id}/like`, `POST /{id}/report`, `GET /reported` (admin).
- `HotelController` — smart search `GET /api/hotels/search?keyword=&city=&minPrice=&maxPrice=&minRating=&amenity=`.
- `SecurityConfig` — opened GET on `/api/room-types/**` and all of `/api/chatbot/**`.

## Frontend

- New services: `roomTypeService.js`, `couponService.js`, `chatbotService.js`, `analyticsService.js`; extended `hotelService.js` (smart search + recommendations), `bookingService.js` (cancel/modify/timeline), `reviewService.js` (like/report).
- `AdminDashboard.jsx` — rewritten with real Recharts: monthly revenue line chart, most-booked bar chart, least-booked pie chart, recent bookings feed, live summary cards (occupancy, revenue, etc).
- `Chatbot.jsx` — floating assistant widget, wired globally into `Layout.jsx`.
- `RecommendedHotels.jsx` — "AI Picks" strip on the Home page, visible only to logged-in users with booking/wishlist history.
- `HotelDetails.jsx` — Room Types section (book a specific room type), review like/report buttons, verified-stay badge.
- `Booking.jsx` — reads `?roomTypeId=` from the URL, prices against that room type's rate, enforces its capacity.
- `Payment.jsx` — coupon code input, live discount preview, booking now carries `roomTypeId` / `discountAmount` / `couponCode`.
- `Dashboard.jsx` — per-booking Cancel (with reason), Modify (dates/guests inline), Timeline (visual stage tracker), Invoice download.
- `Hotels.jsx` — added an Amenity filter alongside the existing city/price/rating/search filters.
- New admin pages: `AdminRoomTypes.jsx`, `AdminCoupons.jsx` (full CRUD), wired into `App.jsx` routes and the admin sidebar.
- `recharts` added to `package.json`.

`npm install && npm run build` was run in this sandbox and completed cleanly — no syntax/import errors in the React app. The Java side couldn't be compiled here (no Maven Central access in this sandbox), so please run `mvn clean install` yourself before deploying — the same patterns as your existing services/controllers were followed throughout.

## Not included in this pass (needs your API keys — see Batch 3)
Google Maps, Weather, Email/OTP verification, currency converter.

## Also not included yet (Batch 4 — polish, ask if you want these next)
Loyalty/wallet/membership, PWA, language switcher, 360°/video gallery, QR code booking, audit logs, compare hotels, admin CRUD for Reviews list moderation UI (backend endpoint `/api/reviews/reported` is ready, just no admin page yet), profile picture/cover upload (needs file storage).

## One thing to seed for testing
Room Types and Coupons are empty until you add some from **Admin → Room Types** / **Admin → Coupons**. Try a coupon like `FLAT500` (flat ₹500 off) or `WELCOME10` (10% off, capped at ₹1000) to test the Payment flow end-to-end.
