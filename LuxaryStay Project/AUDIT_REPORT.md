# LuxuryStay — Batch 4 Audit & Fix Report

## Sandbox constraints (read this first)
This review ran in a sandboxed container with **no internet access and no
MySQL/Maven installed**. I could not literally run `mvn spring-boot:run`,
`npm run dev`, or click through the app in a browser. Everything below is
the result of a genuine line-by-line static audit — reading all 104 backend
endpoints and their frontend callers, tracing the JWT/security flow, and
cross-checking every controller against the frontend that calls it — plus
real, applied code fixes for every concrete bug found. **You still need to
run the Final Verification steps yourself** (commands below) since that's
the only place these fixes get proven end-to-end against a live MySQL DB
and browser.

The good news: the codebase itself is well-built. All 104 endpoints and
every frontend service call I cross-referenced already lined up correctly
(routes, HTTP methods, payload shapes). This wasn't a rescue job — it was
finding and closing real gaps in an otherwise solid app.

---

## A. Issues found & fixes made

### 1. CRITICAL — Privilege escalation via self-registration
`UserService.registerUser` only defaulted `role` to `USER` **if the
client didn't send one** — meaning anyone could `POST /api/users/register`
with `"role": "ADMIN"` in the body and create a fully privileged admin
account for themselves, no login required. The frontend registration form
never sent a role, so this wasn't visible through normal UI testing, but
it was fully exploitable via a direct API call (Postman/curl).

**Fix:** `registerUser` now unconditionally sets `role = USER`, ignoring
anything the client sends. The only legitimate way to grant ADMIN/OWNER
is via an existing admin using `PUT /users/{id}/role`.
- `UserService.java`

### 2. No way to create the first admin at all
Following directly from #1: once self-registration can no longer grant
ADMIN, there was **no seeded admin account and no bootstrap mechanism**
anywhere in the project. `/admin/**` would have been completely
unreachable on a fresh database.

**Fix:** `DataSeeder` now seeds exactly one default admin account (only if
no user with that email exists yet — never overwrites/duplicates), using
credentials from `app.seed.admin-email` / `app.seed.admin-password`
(env-overridable, defaults below). See section G.
- `DataSeeder.java`, `application.properties`

### 3. CRITICAL — Booking/Payment IDOR (any user could access anyone's booking)
`BookingController` and `PaymentController` had no ownership checks on
per-resource endpoints. Any authenticated user could:
- View another user's booking (`GET /api/bookings/{id}`)
- Modify or cancel another user's booking (`PUT /api/bookings/{id}`,
  `/{id}/cancel`, `/{id}/modify`)
- Delete another user's booking (`DELETE /api/bookings/{id}`)
- Download another user's invoice (`GET /api/bookings/{id}/invoice`)
- Pull another user's entire booking history by email
  (`GET /api/bookings/email/{email}`)
- View/modify another user's payment record

**Fix:** added server-side ownership checks (owner-or-ADMIN) to every
single-resource Booking/Payment endpoint, following the same
`Principal`-based pattern already used correctly in `OwnerController`.
`createBooking` now derives the booking's user from the authenticated
principal instead of trusting a client-supplied user id, so no one can
create a booking "as" someone else. `createPayment` re-fetches the real
persisted Booking by id and checks ownership against *that* — the
request body only ever carries a bare `{ id }` for the booking, so
checking the client-supplied object directly would have wrongly denied
every legitimate payment (caught and fixed this before shipping it).
- `BookingController.java`, `PaymentController.java`

### 4. CRITICAL — CORS was never actually enabled
`SecurityConfig` never called `.cors(...)`, so Spring Security installed
no `CorsFilter`, and `OPTIONS` preflight requests were never explicitly
permitted. Since almost every real endpoint requires authentication, and
browsers preflight any request carrying an `Authorization` header, this
would have broken **nearly every authenticated call** between the Vite
dev server (`:5173`) and the backend (`:8080`) — bookings, payments,
admin, owner, wishlist, notifications, profile, everything except plain
public GETs. The API would work fine from Postman/Swagger while silently
failing in the actual browser app.

**Fix:** added a `CorsConfigurationSource` bean (origin configurable via
`CORS_ALLOWED_ORIGINS`, defaults to `http://localhost:5173`), wired it
into the security chain with `.cors(...)`, and explicitly permitted
`OPTIONS /**` so preflight always passes through.
- `SecurityConfig.java`, `application.properties`

### 5. JwtFilter crashed on invalid/expired/tampered tokens
`jwtUtil.extractEmail(jwt)` was called with no try/catch. An expired or
malformed JWT threw an uncaught `JwtException` inside the filter chain
(before Spring's `@ControllerAdvice` ever sees it), producing a raw 500
instead of a clean 401.

**Fix:** wrapped token parsing in a try/catch; a bad token is now treated
as "no credentials," letting the normal authorization rules (and
`JwtAuthenticationEntryPoint`) return a proper 401/403.
- `JwtFilter.java`

### 6. Notification IDOR (minor)
`PUT /api/notifications/{id}/read` had no ownership check — any logged-in
user could mark another user's notification as read by guessing its id.

**Fix:** added the same owner-or-ADMIN check pattern.
- `NotificationController.java`, `NotificationService(Impl).java`

### 7. Seeded hotel images were broken
`DataSeeder` used `source.unsplash.com`, Unsplash's dynamic-redirect
image service — which has been discontinued. Every seeded hotel photo
would render broken.

**Fix:** swapped to `picsum.photos` with a stable per-hotel seed, so every
seeded hotel gets a real, distinct photo that actually loads.
- `DataSeeder.java`

### 8. No image-load fallback anywhere in the frontend
Every `<img>` for hotel/room photos (`HotelCard`, `HotelDetails` — main
image, gallery thumbnails, room-type photos, `Booking`, `Payment`,
`Compare`, `Dashboard`, `AdminHotels`, `OwnerHotels`) had no `onError`
handler, so a broken URL (bad seed data, a deleted upload, offline
network) would just show the browser's broken-image icon.

**Fix:** added `src/utils/imageFallback.js` — a self-contained inline-SVG
placeholder (no network dependency of its own) — and wired `onError`
into all 9 image spots across the app.

### 9. Homepage used hardcoded fake testimonials
`Home.jsx` imported `mockReviews` from a dead `src/data/mockData.js` and
rendered 3 fabricated guest quotes in the "What Our Guests Say" section —
disconnected from the real backend, and would never reflect actual
reviews.

**Fix:** added `getTopReviews()` to `reviewService.js` (pulls real
reviews from `GET /api/reviews`, highest-rated first), Home now fetches
and renders those. If there are no reviews yet (or the fetch fails), the
section is cleanly omitted instead of showing empty cards or crashing.
- `Home.jsx`, `reviewService.js`

### 10. Dead mock scaffolding removed
`src/services/mockApi.js` and `src/data/mockData.js` had zero remaining
references after fixing #9 (confirmed via project-wide grep before
deleting) — removed as genuinely dead code, not functionality.

### 11. Verified NOT a bug (checked and ruled out)
`User.password` uses `@JsonProperty(access = WRITE_ONLY)`, so Jackson
already strips it from every JSON response — including nested `User`
objects inside `Booking`/`Payment`. `/api/users/me` was never actually
leaking the password hash. Added a redundant `setPassword(null)` there
anyway for defense-in-depth, but wanted to be upfront that this wasn't a
live vulnerability, just an extra safety net.

### 12. Known behavior, not fixed (a design tradeoff, not a bug)
`CouponService.applyCoupon` increments `timesUsed` at the moment a coupon
is *previewed/applied* during checkout, not when the booking is actually
paid for. An abandoned cart after applying a coupon will still consume
one use of its limit. Fixing this cleanly means moving the increment
into the booking-confirmation path — a real behavior change, not a bug
fix, so I flagged it here rather than making that call for you.

---

## B. Everything cross-checked and found correct (no changes needed)
- All 104 backend endpoints vs. every frontend service call — routes,
  HTTP methods, and payload shapes all matched.
- All frontend routes from your verification checklist exist in `App.jsx`
  and are wrapped in `ProtectedRoute` with `adminOnly`/`ownerOnly` where
  expected — and the real enforcement is server-side via `@PreAuthorize`,
  which was already correctly applied on every admin/owner endpoint.
- `package.json` — every package actually imported in `src/` is declared;
  no missing-dependency build errors expected.
- Razorpay integration: gracefully reports `configured: false` with no
  keys (no crash), real HMAC-SHA256 signature verification, network
  failures caught and reported cleanly, refund path implemented.
- Coupon logic: percentage/flat discount, min-booking amount, max-discount
  cap, validity window, usage limit, invalid/expired handling, correct
  final total — all correctly implemented (aside from item #12 above).
- Owner/Admin hotel approval flow, wishlist scoping, and the nested
  frontend folder structure (`luxurystay1-frontend/luxurystay1-frontend/`)
  are all as intended — no duplicate/nested project accidentally created.

---

## C. Commands to run the backend
```bash
cd LuxuryStay1
mvn clean install
mvn spring-boot:run
```
Backend serves on `http://localhost:8080`, API under `/api`.

## D. Commands to run the frontend
```bash
cd luxurystay1-frontend/luxurystay1-frontend
npm install
npm run build   # verify it compiles cleanly
npm run dev
```
Frontend serves on `http://localhost:5173`.

## E. MySQL setup required
- Create a database named `luxurystay`.
- Set connection details via env vars (or `application.properties`
  directly) — check `DB_URL` / `DB_USERNAME` / `DB_PASSWORD` (see
  `.env.example` / `application.properties`).
- `ddl-auto=update` will create/update tables on first run; `DataSeeder`
  populates demo hotels/rooms/coupons if the DB is empty. No existing
  data is deleted.

## F. Optional API keys
- `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` — without these, payment
  creation cleanly reports "not configured" instead of crashing.
- `VITE_GOOGLE_MAPS_API_KEY` (frontend `.env`) — maps degrade gracefully
  without it.
- SMTP vars for real email — with `MAIL_ENABLED=false`, OTPs are returned
  directly in the API response (`devOtp`) so registration is fully
  testable without a mail server.

## G. Admin creation / login (now fixed — see items 1 & 2)
On first run against an empty database, `DataSeeder` automatically
creates one admin account:
- **Email:** `admin@luxurystay.com`
- **Password:** `Admin@123`

Override via `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` env vars.
**Change this password before deploying anywhere beyond local dev** —
it's a known default, seeded for local testability only.

## H. Owner testing steps
1. Register/login as a normal user (self-registration is now always a
   plain USER — see item 1).
2. Log in as the seeded admin above, go to `/admin/users`, promote that
   user to `OWNER` via the role-change action.
3. Log back in as that user — `/owner` should now be reachable.
4. Add a hotel from `/owner/hotels` — it's created `approved = false`.
5. Log in as admin, approve it from `/admin/hotels` — it should now
   appear on the public `/hotels` listing (and *only* after approval).
6. As the owner, accept/reject a test booking from `/owner/bookings` and
   confirm the customer gets a notification.

## I. What's now genuinely fixed vs. what still needs a live run
Fixed and traceable in the diff: self-registration privilege escalation,
missing admin bootstrap, booking/payment IDOR, CORS, JWT filter
crash-on-bad-token, notification IDOR, broken seed images, missing image
fallbacks, fake homepage testimonials, dead mock files.

Still needs verification against a real `mvn clean install` + live MySQL
+ browser session (per item A above, I could not run these here):
compile success, full click-through of every page/role, Swagger UI
loading, and the coupon usage-count tradeoff noted in #12 if you decide
to change it.
