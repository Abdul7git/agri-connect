# Agricultural Input Seller & Farmer Store Module — Architecture, API & Deployment Guide

## 1. Impact Analysis & Reuse Strategy
The **Agricultural Input Seller (`AGRI_SELLER`)** role extends **AgriConnect** cleanly as a third user role alongside `FARMER` and `BUYER`:
- **Reused Infrastructure**: `usr_user_mst`, `otp_session_t`, `user_consent_t`, `mst_district`, `mst_mandal`, `mst_village`, `notification_t`, `user_verification_t`, `admin_action_log_t`, Express JWT `authenticate` / `requireRole`, `haversineDistanceKm`, and `MapLocationPicker`.
- **Database Extension (`Migration 003`)**:
  - Safely extends `usr_user_mst.role` & `admin_action_log_t.actor_role` to include `'AGRI_SELLER'` via [003_agri_input_seller.sql](file:///d:/formerconnect/server/database/migrations/003_agri_input_seller.sql) and [migrate.js](file:///d:/formerconnect/server/database/migrate.js) without disturbing existing users.
  - Adds all 14 Seller & Store tables (`agri_seller_master`, `agri_seller_licences`, `agri_product_category`, `agri_product_master`, `agri_product_varieties`, `agri_product_listings`, `agri_product_batches`, `agri_product_inventory`, `agri_product_images`, `agri_farmer_enquiries`, `agri_orders`, `agri_order_items`, `agri_seller_reviews`, `agri_seller_notifications`).

---

## 2. Regulatory & Safety Enforcement
- **Seller Approval Gate**: Sellers registering with `POST /api/agri-seller/register` start as `PENDING` until an Admin verifies their uploaded Seed/Fertilizer/Pesticide licence documents and approves the shop. Product uploads are blocked (`403`) until shop approval.
- **Category Licensing Rules**:
  - `SEEDS`, `FERTILIZERS`, and `PESTICIDES` require a valid non-expired matching licence in `agri_seller_licences`.
  - `PESTICIDES` strictly require `activeIngredient`, `targetCrop`, and `approvedLabelInfo` before submission.
- **Stock & Batch Integrity**: Stock updates use database transactions enforcing `available_stock >= 0`, batch expiry validation (`expiryDate > mfgDate`), and full movement ledger logging (`agri_product_inventory`).

---

## 3. REST API Summary (`/api/agri-seller` & `/api/agri-store`)

### Seller Endpoints (`/api/agri-seller`)
- `POST /register` — Multi-part Seller onboarding (shop photo, licence docs, GST, address, GPS).
- `GET /profile`, `PUT /profile`, `POST /licences` — Manage shop details and regulatory licences.
- `GET /dashboard` — Returns KPIs (Total/Active/Inactive/Pending Products, Farmer Enquiries, Orders, Low Stock, Expiring Batches).
- `POST /products`, `GET /products`, `PUT /products/:id`, `DELETE /products/:id` — Multi-image product CRUD scoped strictly to `req.user.seller_id`.
- `GET /inventory`, `POST /inventory` — Batch & stock additions/adjustments with negative-stock blocking & alerts.
- `GET /enquiries`, `PUT /enquiries/:id` — Respond to farmer enquiries (`New`, `Viewed`, `Responded`, `Negotiating`, `Converted`, `Closed`) and convert to stock-deducted orders.
- `GET /orders`, `PUT /orders/:id`, `GET /reports`, `GET /notifications`.

### Farmer Store Endpoints (`/api/agri-store`)
- `GET /categories` — Seeded `SEEDS`, `FERTILIZERS`, `PESTICIDES`, `EQUIPMENT` categories & product catalog masters.
- `GET /products` — Filters (`search`, `category`, `crop`, `brand`, `variety`, `minPrice`, `maxPrice`, `districtId`, `mandalId`, `availableOnly`) + sorting (`nearest`, `price_asc`, `price_desc`, `recent`).
- `GET /products/:id`, `GET /sellers` — Full details, batches, and distance-sorted verified shops.
- `POST /enquiries`, `GET /enquiries/my` — Farmer sends & tracks enquiries with Seller notification alerts.

### Admin Management Endpoints (`/api/agri-seller/admin`)
- `GET /overview` — Combined Sellers, expiring licences, product moderation queue, enquiries & KPIs.
- `PATCH /sellers/:id/approval`, `PATCH /licences/:id/verify`, `PATCH /products/:id/approval`, `POST /categories`.

---

## 4. Verification & Deployment
```bash
# 1. Run migrations & seeders
npm --prefix server run migrate

# 2. Run all backend tests (marketplace + AI farming + Agri Input Seller)
npm --prefix server test

# 3. Build React Web Client
npm --prefix client run build

# 4. Start backend & web dev servers
npm --prefix server run start
npm --prefix client run dev
```
