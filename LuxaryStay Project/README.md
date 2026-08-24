# LuxuryStay — Hotel Booking System

Spring Boot + React hotel booking platform. Backend in `LuxuryStay1/`, frontend in `luxurystay1-frontend/luxurystay1-frontend/`.

## Status: frontend is now wired to the real backend

Every page calls real `/api/...` endpoints via axios (`src/services/*Service.js`) — the old `mockApi.js` (localStorage-only fake data) is no longer imported anywhere in the app. Login stores a real JWT; every subsequent request attaches it automatically (`src/services/api.js` interceptor).

**I could not run/build this myself to give you a 100% guarantee.** This sandbox has no internet access to Maven Central and no MySQL, so `mvn compile` / `spring-boot:run` were never actually executed here — everything below was hand-written and carefully re-read, not build-tested. Follow "First run" below and if anything throws, send me the exact stack trace and I'll fix it fast.

### What was actually broken in the original upload (fixed now)
- `AuthController` / `JwtFilter` referenced a `CustomUserDetailsService` class that didn't exist anywhere in the project → the app could not have started. Created it (`service/impl/CustomUserDetailsService.java`).
- `HotelService`, `BookingService`, `PaymentService`, `ReviewService` were interfaces with **zero implementations** → Spring would fail at startup with "no qualifying bean". Implemented all four in `service/impl/`.

### New backend features
- Forgot/Reset/Change password (`POST /api/auth/forgot-password`, `/reset-password`, `/change-password`). No SMTP is configured, so the reset token comes back in the API response instead of an email — the frontend's Forgot Password page shows it directly so the flow is testable end-to-end. Wire a real `JavaMailSender` before using this in production.
- Wishlist module (`/api/wishlist`) — add/remove/list per logged-in user.
- Admin user management (`GET/DELETE /api/users`, admin-only).
- PDF invoice download (`GET /api/bookings/{id}/invoice`) — hand-written minimal PDF writer, since this environment couldn't download a PDF library (itext/pdfbox) from Maven Central to add as a dependency. Works, but swap in a real library later for anything beyond plain text invoices.
- `guests` field added to `Booking`; `phone`/`address` on `User` with a `PUT /api/users/me` to update them.
- Broader exception handling: validation errors, duplicate email, bad credentials, access denied, business-rule violations (e.g. already-wishlisted) all return structured JSON with a real message instead of a raw 500.
- Hotel browsing (`GET /api/hotels*`) and reading reviews are public; booking, reviewing, wishlist, and all admin actions require login (`@PreAuthorize` role checks).

### Frontend wiring notes
- Backend has no query-param filtering/pagination on `/api/hotels` — the frontend fetches the full list once and does search/filter/sort/pagination client-side (`hotelService.js`). Fine for a demo-sized hotel list; if you add hundreds of hotels, move this server-side.
- Backend entity relations (`Booking.user`, `Booking.hotel`, `Review.user`, etc.) are sent/received as `{ id: <id> }` references — standard for a project with no separate DTO layer. If Jackson ever complains about circular references when you add more nested data, that's the first place to look.
- Login/Register now show the **real** error from the backend (wrong password, duplicate email, server unreachable) — nothing is silently faked anymore.

## First run

**Backend:**
```
cd LuxuryStay1
# 1. Create a MySQL database named `luxurystay`
# 2. Set your MySQL username/password in src/main/resources/application.properties
./mvnw spring-boot:run
```
Swagger UI: http://localhost:8080/swagger-ui.html — use this to sanity-check each endpoint independently if something fails.

**Frontend:**
```
cd luxurystay1-frontend/luxurystay1-frontend
npm install
npm run dev
```

**First-time setup:** register a normal account via the UI, then in MySQL run `UPDATE users SET role='ADMIN' WHERE email='your@email.com';` to make yourself an admin (there's no admin signup route by design — that's standard practice).

## If something errors on first run
Most likely causes, in order:
1. MySQL not running / database `luxurystay` doesn't exist / wrong credentials in `application.properties`.
2. Port 8080 or 5173 already in use.
3. A typo I couldn't catch without compiling — check the stack trace's file/line and send it over.
