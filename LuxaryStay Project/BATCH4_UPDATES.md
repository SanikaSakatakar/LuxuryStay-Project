# LuxuryStay — Batch 4: Owner Role, Notifications, 50+ Hotels, Bonus Features

Everything below is ADDED on top of Batch 1-3 — nothing existing was removed, renamed, or redesigned. All backward-compatible defaults are set so old data/behavior is untouched (see notes per feature).

## 1) 50+ Hotels
`DataSeeder.java` runs once on startup and adds 50-70 demo hotels across Pune/Mumbai/Goa/Delhi/Bangalore/Hyderabad/Jaipur/Chennai/Nagpur/Nashik, across 7 categories (Budget/Luxury/Resort/Villa/Beach/Family/Business), with amenities, discount %, available rooms. It only seeds while your hotel count is under 40 — it will NOT touch or duplicate your existing 3 hotels, and never reseeds once you're past that threshold.

## 2) Smart Search
- Category filter (Luxury/Budget/Resort/Villa/Beach/Family/Business) added to Hotels page and backend `smartSearch`
- Amenity filter (already had this from Batch 2) now covers Free WiFi/Pool/Parking/Breakfast/AC/Family Friendly etc.
- Price sort, rating filter, city filter — already existed, untouched

## 3) Admin Dashboard — extended
- New cards: Active Users, Pending Bookings, Cancelled Bookings (on top of existing Total Hotels/Users/Bookings/Revenue/Occupancy)
- Block / Unblock users (new buttons in Admin → Users) — a blocked user is rejected at login with a clear message
- Promote/demote a user to Owner role (crown icon in Admin → Users)
- Approve button for hotels submitted by Owners (Admin → Hotels) — owner-submitted hotels show a "pending approval" badge until approved

## 4) Hotel Owner Dashboard (new role: OWNER)
- New `Role.OWNER` — promote any user via Admin → Users
- `/owner` — Owner's own dashboard: total hotels, today's bookings, revenue, pending requests, total customers
- `/owner/hotels` — Owner adds/edits/deletes ONLY their own hotels (enforced server-side, not just hidden in UI) — new hotels go in as "pending approval" until Admin approves them
- `/owner/bookings` — Owner sees bookings made on their hotels, can Accept/Reject. Rejecting cancels the booking, refunds if paid via Razorpay, and notifies the guest.
- Existing booking/payment/cancel flows for admin-managed hotels are untouched — the new `ownerStatus` field defaults to `ACCEPTED` on every booking so nothing changes unless a hotel actually has an owner who acts on it.

## 5) Recommendation System
Already built in Batch 2 (rule-based, using booking history + wishlist + budget + rating) — untouched, still on the Home page.

## 6) Notification System
- Real backend: `Notification` entity + `/api/notifications` endpoints
- Bell icon in the navbar (desktop) — unread badge, dropdown list, mark-read/mark-all-read, polls every 30s
- Triggers wired: booking confirmed, booking cancelled, payment successful, coupon applied, booking accepted/rejected by an owner

## 7) Analytics
- Admin analytics extended (see #3)
- Owner analytics — new, scoped to their own hotels only (`/api/owner/analytics/summary`)

## 8) Bonus Features
- Recently Viewed Hotels — client-side (localStorage), shows on Home after you view 1+ hotel
- Hotel Comparison — checkbox "Compare" on hotel cards (Hotels page), floating compare bar, side-by-side table at `/compare`
- Popular Hotels / Top Rated Hotels / Featured Deals — three new sections on Home, derived from existing hotel data (no extra backend calls)
- Invoice PDF, booking receipt — already existed (Batch 1/2), untouched

## Database
No existing tables/columns removed. New: `notifications`, plus new nullable/defaulted columns on `hotels` (owner_id, category, discount_percent, available_rooms, approved, latitude, longitude — some from earlier batches), `users` (blocked), `bookings` (owner_status). `ddl-auto=update` will add these automatically on next backend start — your existing rows keep their data, new columns just get sensible defaults (approved=true, ownerStatus=ACCEPTED, blocked=false) so old behavior is unchanged.

## Before you run it
1. `mvn clean install` (your own internet — Maven Central isn't reachable from this sandbox)
2. Start the backend once — DataSeeder adds the 50+ hotels automatically, one time only
3. To test the Owner flow: log in as Admin → Users → click the crown icon on any user to make them an Owner → log in as that user → `/owner`
4. `npm install && npm run dev` for frontend (also verified with a clean `npm run build` in this sandbox — zero errors)
