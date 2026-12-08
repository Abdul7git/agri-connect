# AgriConnect REST API Documentation

Base URL: `/api`
Authentication: `Authorization: Bearer <JWT_TOKEN>`
Language Header: `Accept-Language: te | en` (defaults to `te`)

---

## 1. Health & Master Data

### `GET /api/health`
Returns service and database health status.

### `GET /api/master/bootstrap`
Single-call payload for slow rural connections returning `districts`, `mandals`, `villages`, `categories`, `products`, `varieties`, `units`, and `grades`.

Individual endpoints:
- `GET /api/master/districts`
- `GET /api/master/mandals?districtId=1`
- `GET /api/master/villages?mandalId=1`
- `GET /api/master/categories`
- `GET /api/master/products?categoryId=1&q=chilli`
- `GET /api/master/varieties?productId=1`
- `GET /api/master/units`
- `GET /api/master/grades`

---

## 2. Authentication & User Management

### `POST /api/auth/request-otp`
Rate-limited (10 requests / 10 mins).
```json
{ "mobileNumber": "9848011111", "purpose": "LOGIN" }
```
*Note: `devOtp` is returned only when `NODE_ENV !== 'production'` and `OTP_DEV_ECHO=true`.*

### `POST /api/auth/verify-otp`
Verifies 6-digit OTP, creates user if new, and returns JWT + `needsProfileCompletion`.
```json
{ "mobileNumber": "9848011111", "otp": "123456", "role": "FARMER", "preferredLanguage": "te" }
```

### `POST /api/auth/login-password`
Admin & Field Coordinator login with mobile number and bcrypt-verified password.

### `POST /api/auth/register-farmer` *(Auth required)*
Completes farmer profile (`INDIVIDUAL | TENANT | FPO | COOPERATIVE`), cascading location (`districtId`, `mandalId`, `villageId`), GPS (`latitude`, `longitude`), primary farm, KYC verification ticket, and consent settings.

### `POST /api/auth/register-buyer` *(Auth required)*
Completes buyer profile (`WHOLESALER | RETAILER | MILLER | EXPORTER | AGGREGATOR | PROCESSOR | RETAIL_CHAIN`), address, and preferred product IDs.

### `GET /api/auth/me` *(Auth required)*
Returns user, `farmerProfile`, `buyerProfile`, and `consent`.

### `PATCH /api/auth/language` *(Auth required)*
Body: `{ "language": "te" | "en" }`

### `PATCH /api/auth/consent` *(Auth required)*
Body: `{ "sharePhoneWithBuyers": true, "shareWhatsappWithBuyers": true, "shareExactFarmGps": true }`

### `POST /api/auth/fcm-token` *(Auth required)*
Registers device token in `fcm_device_token_t` for Firebase Cloud Messaging push alerts.

---

## 3. Farmer Operations

### `GET /api/farmers/dashboard` *(FARMER)*
Returns counts: `totalProducts`, `upcomingHarvest`, `availableForSale`, `drafts`, `enquiriesCount`, `newEnquiriesCount`, `unreadNotifications`.

### `GET /api/farmers/farms` | `POST /api/farmers/farms` | `DELETE /api/farmers/farms/:farmId` *(FARMER)*
Manage multiple farms with survey number, acres, irrigation type, and GPS.

### `POST /api/farmers/verification` *(FARMER | BUYER, multipart/form-data)*
Uploads verification document (`document`, `documentType`, `documentNumberMasked`) up to 5MB (JPEG/PNG/WEBP/PDF).

---

## 4. Product Listings & Search

### `GET /api/listings` *(Public / Optional Auth)*
Query params:
- `categoryId`, `productId`, `varietyId`
- `districtId`, `mandalId`, `villageId`
- `harvestStatus` (`UPCOMING | READY_FOR_HARVEST | ALREADY_HARVESTED`)
- `gradeId`, `minQty`, `minPrice`, `maxPrice`, `harvestBefore`
- `lat`, `lng`, `distanceKm` (`25 | 50 | 100 | 200`)
- `q` (English or Telugu crop/variety/village search)
- `sort` (`newest | distance | price_asc | price_desc | harvest_date`)
- `page`, `limit`

### `GET /api/listings/my` *(FARMER)*
Lists all farmer listings including `DRAFT`, `ACTIVE`, `PARTIALLY_SOLD`, `FULLY_SOLD`, `INACTIVE`.

### `GET /api/listings/:id` *(Public / Optional Auth)*
Returns full listing details, media, consent-filtered contact visibility (`phoneNumber`, `whatsappNumber`), `isSaved`, and `history` (owner/admin only).

### `POST /api/listings/upload-images` *(FARMER, multipart/form-data)*
Accepts up to 5 JPEG/PNG/WEBP images (`images`), max 5MB each.

### `POST /api/listings` *(FARMER)*
Creates a listing (`listingStatus: "ACTIVE" | "DRAFT"`). If `ACTIVE`, runs bidirectional matching engine and notifies matching buyers.

### `PUT /api/listings/:id` *(FARMER | ADMIN)*
Updates price, available quantity, harvest date, or transitions status (`PARTIALLY_SOLD`, `FULLY_SOLD`, `INACTIVE`, or publishes a `DRAFT`). Logs changes to `listing_history_t`.

### `GET /api/listings/:id/matches` *(FARMER | ADMIN)*
Returns scored matching buyer requirements for the listing.

---

## 5. Buyer Operations, Requirements & Enquiries

### `GET /api/buyers/dashboard` *(BUYER)*
### `GET /api/buyers/favourites` | `POST /api/buyers/favourites` | `DELETE /api/buyers/favourites/:listingId` *(BUYER)*
### `POST /api/buyers/contact-log` *(BUYER)*
Validates farmer consent (`user_consent_t`) before logging `CALL | WHATSAPP | VIEW_PHONE` and returning phone/WhatsApp URL.
### `POST /api/buyers/report` *(Auth required)*
Submits a listing/user report to `complaint_t`.

### `GET /api/requirements` | `POST /api/requirements` | `PUT /api/requirements/:id` | `GET /api/requirements/:id/matches`
Buyer publishes purchase requirement; matching engine normalizes units/prices to KG, evaluates harvest date, quality grade, and Haversine distance, notifies matching farmers via `notification_t` + FCM, and returns ranked farmer listings.

### `POST /api/enquiries` *(BUYER)*
Sends direct enquiry to farmer and triggers `NEW_ENQUIRY` notification.
### `GET /api/enquiries/farmer` *(FARMER)*
### `GET /api/enquiries/buyer` *(BUYER)*
### `PATCH /api/enquiries/:id/status` *(FARMER | ADMIN)*

---

## 6. Notifications

- `GET /api/notifications`
- `PATCH /api/notifications/:id/read`
- `PATCH /api/notifications/read-all`

---

## 7. Admin & Field Coordinator Operations

Requires `ADMIN` or `FIELD_COORDINATOR` role (master/user-suspension/role mutations require `ADMIN`).
- `GET /api/admin/analytics`
- `GET /api/admin/users` & `PATCH /api/admin/users/:id/status`
- `GET /api/admin/verifications` & `PATCH /api/admin/verifications/:id`
- `GET /api/admin/listings` & `PATCH /api/admin/listings/:id/approval`
- `GET /api/admin/requirements`
- `GET /api/admin/enquiries`
- `GET /api/admin/complaints` & `PATCH /api/admin/complaints/:id`
- `GET /api/admin/coordinators` & `POST /api/admin/coordinators`
- `POST /api/admin/masters/categories | products | varieties | locations`
- `GET /api/admin/roles` & `PUT /api/admin/roles`
- `GET /api/admin/audit-logs`
- `GET /api/admin/reports/export`
