# AgriConnect — Direct Farmer-to-Buyer Agricultural Marketplace

**Initial Launch:** Guntur, Krishna, and Bapatla Districts, Andhra Pradesh, India  
**Languages:** Telugu (తెలుగు — Default for Farmer Onboarding) & English

AgriConnect connects farmers directly with verified agricultural buyers (wholesalers, millers, exporters, processors, and retail chains) with zero middlemen or automated order locking. Farmers and buyers negotiate and communicate directly via phone call, WhatsApp, or in-app enquiries.

---

## Repository Structure

```text
formerconnect/
├── server/                   # Node.js + Express REST API & MySQL/SQLite persistence
│   ├── database/
│   │   ├── migrations/       # MySQL schema (001_initial_schema.sql) + SQLite mirror
│   │   ├── migrate.js        # Schema migration runner
│   │   ├── seed_master.js    # Districts, mandals, villages, crops, varieties, units, grades
│   │   └── seed_dev.js       # Development-only sample data (guarded against production)
│   ├── src/
│   │   ├── config/           # Env & DB pool/transaction wrapper
│   │   ├── middleware/       # JWT auth, RBAC, Zod validation, Multer uploads, Rate limiters
│   │   ├── routes/           # Auth, Master, Farmers, Listings, Buyers, Requirements, Enquiries, Notifications, Admin
│   │   ├── services/         # Bidirectional Matching Engine, FCM Notifications, Audit Logging
│   │   └── utils/            # Haversine geo distance, bilingual API messages
│   └── tests/                # End-to-end automated workflow tests (node --test)
├── client/                   # Responsive React Web App (Buyer Marketplace, Farmer Portal, Admin Dashboard)
│   ├── public/crops/         # Fast-loading agricultural category & crop SVG visuals
│   └── src/
│       ├── components/       # Navbar, PageBackBar, ListingCard, Telugu VoiceInputButton, MapLocationPicker
│       ├── context/          # LanguageContext, AuthContext, MasterDataContext
│       ├── i18n/             # Telugu (te.json) & English (en.json) dictionaries
│       └── pages/            # Landing + Home Dashboard, OTP Onboarding, Farmer 10-Step Wizard, Buyer Search/Details, Admin Dashboard
└── docs/                     # API.md & DEPLOYMENT.md
```

> **Mobile App Frontend Repo:** Located separately in `D:\agriconnect app` (connects to this repo's `server/` REST API).

---

## Quick Start (Local Development)

1. **Run Server Tests:**
   ```bash
   npm run test:server
   ```
2. **Start Backend Server (`server/`):**
   - Copy `server/.env.example` to `server/.env` (set `DB_CLIENT=sqlite` if MySQL is not installed locally, or configure MySQL credentials).
   - Seed master + sample dev data: `npm run seed`
   - Start API: `npm run dev:server` (or `npm --prefix server run start`)
3. **Start Web Client (`client/`):**
   ```bash
   npm run dev:client
   ```
4. **Build Web Client:**
   ```bash
   npm run build:client
   ```

---

## Key Features Implemented

- **Farmer Experience:** Telugu-default OTP onboarding, 6-card visual dashboard, 10-step Add Product wizard with crop photographs, Telugu voice-assisted entry (`te-IN`), client-side image compression, offline/server draft saving, and direct Call/WhatsApp enquiry actions.
- **Buyer Experience:** OTP registration, multi-filter crop search (product, variety, district/mandal/village, 25/50/100/200 KM radius, quantity, price, harvest date, quality grade), Google Maps location preview, Save/Report listing, and Purchase Requirements.
- **Bidirectional Matching Engine:** Matches farmer listings ↔ buyer requirements across normalized units/prices (KG/Quintal/Tonne/Bag), quality grade rank, harvest date, and Haversine distance, triggering bilingual in-app & FCM notifications.
- **Admin & Field Coordinator Dashboard:** 12 live analytics KPIs & tables (district registrations, product availability, price comparison, engagement) plus User Management, KYC Verification, Listing Approval, Master Data CRUD, Complaints, Roles & Permissions, CSV Report Export, and Audit Logs.
- **Security & Privacy:** Mobile OTP with bcrypt hashing & rate limiting, JWT + RBAC, Zod validation, MIME/size upload checks, audit logging, and consent-based phone/WhatsApp visibility (`user_consent_t`).
