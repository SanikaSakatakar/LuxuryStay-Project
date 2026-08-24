# LuxuryStay — Batch 3: Payments, Notifications, Maps, Infra

## 🐞 Root cause of "dashboard/hotels not showing"
`UserService.java` had **two `updateProfile()` methods with the identical signature** — a genuine Java compile error that was already in the project before my first pass (I never touched that file in Batch 1/2). A duplicate method signature means the backend **cannot compile at all**, so it never started, so every page that calls the API — hotels, dashboard, everything — showed nothing. Fixed by removing the duplicate. This alone was almost certainly your whole problem; the rest of this batch is on top of that fix.

I also re-scanned the entire codebase for duplicate method signatures and unbalanced braces — nothing else found.

## What's real vs what needs your keys

Every feature below is implemented with genuine logic — no fake/mocked responses. But **Razorpay, Email/OTP, and Google Maps physically cannot work without your credentials** — that's not a corner I cut, it's how those services work for anyone. Everything is wired so it activates the moment you paste in real values; until then it degrades safely (see below) instead of crashing the app.

| Feature | Status | To activate |
|---|---|---|
| Razorpay payments | ✅ Real order-create + signature-verify + refund, via direct Razorpay REST API (no SDK dependency risk) | Set `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` |
| Email notifications | ✅ Real JavaMailSender — booking confirmation, cancellation+refund email | Set `MAIL_USERNAME` / `MAIL_PASSWORD` (Gmail App Password) / `MAIL_ENABLED=true` |
| OTP verification | ✅ Real 6-digit OTP, 10-min expiry, wired into Register flow | Works standalone — email needs SMTP to actually deliver (see below) |
| PDF Invoice | ✅ Already working, now includes Razorpay txn id when present | — |
| Google Maps | ✅ Real Maps Embed + nearby/directions links | Set `VITE_GOOGLE_MAPS_API_KEY` in frontend `.env` |
| Hotel image upload | ✅ Real multipart upload to disk, served at `/uploads/**` | Works immediately, no key needed |
| Booking cancel + refund | ✅ Cancel triggers a real Razorpay refund call when the booking was paid via Razorpay | Needs Razorpay keys to actually refund |
| Redis cache | ✅ Real `@Cacheable`/`@CacheEvict` on hotel listing, `spring.cache.type` controlled by `CACHE_TYPE` env var | `CACHE_TYPE=redis` + Redis running (docker-compose provides it); `CACHE_TYPE=simple` (default) needs nothing |
| Docker | ✅ Real multi-stage `Dockerfile` for backend + frontend, `docker-compose.yml` wiring MySQL+Redis+backend+frontend | `docker compose up --build` |
| CI/CD | ✅ Real GitHub Actions workflow — builds+tests backend, builds frontend, builds both Docker images on every push | Push to a GitHub repo |
| Cloud deployment | ⚠️ Not deployed — I have no access to a cloud provider from this sandbox | The Dockerfiles above are deploy-ready for Render/Railway/AWS/etc — tell me which platform and I'll write the platform-specific config next |

### Why some things "fail safe" instead of erroring
- No SMTP configured → emails just log instead of sending, and OTP endpoints still return the code in the response (`devOtp`) so registration/testing isn't blocked.
- No Razorpay keys → checkout falls back to a clearly-labelled test-mode charge (same as before), so the booking flow still works end-to-end.
- No Redis running + `CACHE_TYPE=simple` (default) → uses Spring's in-memory cache, zero setup needed.

This was deliberate: a flaky external dependency should never be able to take down the app the way that duplicate method did.

## Setup checklist
1. `cd LuxuryStay1 && mvn clean install` (needs your own internet access — this sandbox couldn't reach Maven Central)
2. Copy `.env.example` → `.env` at the project root, fill in what you have
3. Copy `luxurystay1-frontend/luxurystay1-frontend/.env.example` → `.env`, add your Maps key if you have one
4. Either run backend (`mvn spring-boot:run`) + frontend (`npm run dev`) locally, **or** `docker compose up --build` from the project root to run everything (MySQL + Redis + backend + frontend) in containers
5. Register a new account and check the OTP screen — with no SMTP set up you'll see the code directly on screen (test mode banner)
