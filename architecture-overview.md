# Barista Biryani — Food Ordering App & Cloud Kitchen Architecture

Building an app like **Zomato, Domino’s, or KFC** for your cloud kitchen (**Barista Biryani**) looks simple on the surface—*browse menu, add to cart, pay, track order*—but roughly **70% of the engineering work is invisible** to the customer.

---

## 1. The "Unnoticed" Features That Are Vital to Run

- **Polygon Geofencing (Not Just a Radius):** Production apps use drawn map polygons and road-distance APIs to decide *if* a user is serviceable and *what* the delivery fee should be.
- **Real-Time Inventory & Kitchen Throttling:** Immediately mark items **"Sold Out"** or dynamically increase ETA when the kitchen is overloaded.
- **Server-Side Price & Cart Validation:** Never trust prices sent from the user's phone. The backend recalculates item prices, add-ons, packaging charges, GST, coupon eligibility, and delivery fees on every checkout request.
- **Idempotency & Double-Charge Prevention:** Idempotency keys ensure the backend creates **one** order and charges **once**, even on flaky mobile networks.
- **Webhook-Driven Payment Confirmation:** The backend listens to secure server-to-server **webhooks** from the payment gateway rather than relying on the frontend.
- **OTP Rate-Limiting & COD Fraud Prevention:** Rate-limit login OTPs to prevent SMS abuse, and track failed/rejected COD orders per phone number.
- **Kitchen "Loud Alarm" & Auto-Reject Timer:** Kitchen apps play a persistent loud ringtone until someone taps *Accept*, and auto-alert or auto-cancel/refund if unaccepted.

---

## 2. The 3 Separate Interfaces You Need

1. **Customer App / Web App** (Ordering, Paying, Tracking)
2. **Kitchen Display System (KDS) & Admin Panel** (Accept orders, print KOTs, mark food ready, toggle out-of-stock items, manage coupons, view sales)
3. **Delivery Partner App** *(Optional if you outsource delivery via 3PL)*

---

## 3. Frontend Breakdown (Sections & Components)

### Customer App / Website
- **Location Gate:** Auto-detect GPS, address search/autocomplete, saved addresses (*Home, Work*), serviceability check.
- **Home / Discovery:** Hero banners, category pills, Veg/Non-Veg filter toggle, Best Sellers.
- **Menu & Item Customizer:** Variants (*Single / Half / Full / Handi*), Add-ons (*Raita, Salan, etc.*), spice level/notes.
- **Cart & Upsell Drawer:** Quantity controls, upsells, coupon validation, Delivery vs. Self-Pickup, delivery instructions, transparent bill breakdown.
- **Live Order Tracking Screen:** Status stepper + live map + rider contact.
- **Account & Retention:** Order history, 1-Tap Reorder, Saved addresses, Loyalty/Wallet, Support.

### Kitchen & Admin Dashboard
- **Live Order Queue:** *New*, *Preparing*, *Ready*, *Dispatched*, *Completed*.
- **KOT Printer Integration:** Thermal printer support.
- **Menu & Stock Manager:** One-tap toggle for out-of-stock items.
- **Analytics & Reports:** Daily revenue, peak hours, top-selling items, GST reports.

---

## 4. Backend, APIs & Database Architecture

### Core Backend Modules
1. **Auth Service:** Phone OTP login, JWT tokens.
2. **Catalog Service:** Menu items, variants, tax slabs (e.g., 5% restaurant GST), availability schedules.
3. **Cart & Pricing Engine:** Totals, coupon rules.
4. **Order Service (State Machine):** Strict order status transitions.
5. **Payment Service:** Payment sessions, signature verification, webhooks, refunds.
6. **Dispatch & Tracking Service:** Rider assignment / 3PL APIs, GPS streaming.
7. **Notification Service:** Push, SMS, WhatsApp, Email.

### Typical API Calls
- `POST /auth/send-otp` & `POST /auth/verify-otp`
- `GET /serviceability?lat=...&lng=...`
- `GET /menu`
- `POST /cart/validate`
- `POST /orders`
- `POST /payments/webhook`
- `PATCH /kitchen/orders/:id/status`
- `WebSocket /ws/orders/:id`

### Databases
- **Primary DB (PostgreSQL):** Users, orders, payments, menu, coupons.
- **In-Memory Cache (Redis):** Active carts, OTP rate-limits, live rider GPS, menu caching.
- **Object Storage + CDN (AWS S3 / Cloudflare R2):** Food images (WebP).

---

## 5. Order System & Real-Time Tracking

- **Order Lifecycle:** `PENDING_PAYMENT` → `PLACED` → `ACCEPTED` → `PREPARING` → `READY_FOR_PICKUP` → `OUT_FOR_DELIVERY` → `DELIVERED` (plus `CANCELLED`, `FAILED`, `REFUND_INITIATED`, `REFUNDED`).
- **Real-Time Updates:** WebSockets / Firebase Realtime DB / SSE for status updates; Rider App sends GPS every 5–10 seconds to Redis.

---

## 6. Payment Gateway Integration

- **Gateways:** Razorpay, Cashfree, or PayU.
- **Modes:** UPI Intent/QR, Cards, Wallets, Netbanking, COD.
- **Webhooks & Refunds:** Server-to-server webhook verification, automated Refund API calls on cancellations, and daily settlement reconciliation.

---

## 7. Notifications System

- **Push:** FCM (Android/Web) & APNs (iOS).
- **SMS & WhatsApp:** Login OTPs, order updates, tracking links (requires DLT registration in India for transactional SMS).
- **Kitchen Alerts:** Persistent audio alerts on the kitchen tablet.

---

## 8. Delivery Confirmation & Logistics

- **Option A (3PL):** Integrate via API with Shadowfax, Porter, Borzo, or Shiprocket Quick.
- **Option B (In-House Riders):** Rider App with Delivery OTP/PIN, Photo Proof of Delivery, Geofence Lock (must be within 50–100m to mark delivered), and COD Cash Ledger.

---

## 9. Hosting & Infrastructure

- **Web / Admin:** Vercel, Netlify, or Cloudflare Pages.
- **Backend / WebSockets:** AWS (EC2/ECS), Google Cloud Run, Railway, or DigitalOcean.
- **Managed DB & Redis:** AWS RDS / Supabase / Neon + Upstash / Redis Cloud.
- **Maps:** Google Maps APIs (with debouncing, session tokens, and caching to control costs).

---

## 10. Publishing to Google Play Store & Apple App Store

- **Google Play Store:** \$25 one-time fee; new personal accounts require a closed test with 12+ testers for 14 days; `.aab` bundle + Data Safety form.
- **Apple App Store:** \$99/year; requires macOS/Xcode (or EAS/Codemagic); mandates in-app "Delete Account" button and a demo login account for reviewers.

---

## 11. Hidden Development Work

- Staging vs. Production environments
- Error tracking & monitoring (e.g., Sentry)
- Compliance & Legal (FSSAI license, GSTIN, automated GST invoices, Privacy/Refund policies)
- Edge-case handling (offline kitchen tablet, address edits, coupon invalidation)
- Deep linking & Analytics funnel tracking
