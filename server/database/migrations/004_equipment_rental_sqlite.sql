-- Farm Equipment Rental Marketplace Module - SQLite Migration (004)
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS eq_rental_category (
  category_id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_code TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_te TEXT NOT NULL,
  description_en TEXT NULL,
  description_te TEXT NULL,
  image_url TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS eq_rental_listing (
  equipment_id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_user_id INTEGER NOT NULL REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  category_id INTEGER NOT NULL REFERENCES eq_rental_category(category_id),
  equipment_name TEXT NOT NULL,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  manufacturing_year INTEGER NULL,
  capacity_hp TEXT NOT NULL,
  condition_status TEXT NOT NULL DEFAULT 'GOOD' CHECK (condition_status IN ('EXCELLENT', 'GOOD', 'FAIR', 'NEEDS_REPAIR')),
  registration_number TEXT NULL,
  description_text TEXT NOT NULL,

  rate_per_hour REAL NULL,
  rate_per_day REAL NULL,
  rate_per_acre REAL NULL,
  rate_per_operation REAL NULL,
  primary_pricing_unit TEXT NOT NULL DEFAULT 'HOUR' CHECK (primary_pricing_unit IN ('HOUR', 'DAY', 'ACRE', 'OPERATION')),
  min_rental_duration REAL NOT NULL DEFAULT 1,
  min_duration_unit TEXT NOT NULL DEFAULT 'HOUR' CHECK (min_duration_unit IN ('HOUR', 'DAY', 'ACRE', 'OPERATION')),
  security_deposit REAL NOT NULL DEFAULT 0,
  operator_charge REAL NOT NULL DEFAULT 0,
  operator_available INTEGER NOT NULL DEFAULT 1,
  transport_charge REAL NOT NULL DEFAULT 0,
  delivery_available INTEGER NOT NULL DEFAULT 1,
  fuel_policy TEXT NOT NULL DEFAULT 'EXCLUDED' CHECK (fuel_policy IN ('INCLUDED', 'EXCLUDED')),
  price_negotiable INTEGER NOT NULL DEFAULT 0,

  state_name TEXT NOT NULL DEFAULT 'Andhra Pradesh',
  district_id INTEGER NOT NULL REFERENCES mst_district(district_id),
  mandal_id INTEGER NOT NULL REFERENCES mst_mandal(mandal_id),
  village_id INTEGER NULL REFERENCES mst_village(village_id),
  pickup_address TEXT NOT NULL,
  latitude REAL NULL,
  longitude REAL NULL,
  service_radius_km INTEGER NOT NULL DEFAULT 25,
  available_from_date TEXT NULL,
  available_to_date TEXT NULL,
  available_time_slots_json TEXT NULL,
  blocked_dates_json TEXT NULL,

  listing_status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (listing_status IN ('DRAFT', 'PENDING_APPROVAL', 'ACTIVE', 'INACTIVE', 'REJECTED', 'SUSPENDED')),
  admin_approval_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (admin_approval_status IN ('PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED')),
  approval_remarks TEXT NULL,
  approved_by INTEGER NULL REFERENCES usr_user_mst(user_id),
  approved_at TEXT NULL,
  owner_verified INTEGER NOT NULL DEFAULT 0,
  views_count INTEGER NOT NULL DEFAULT 0,
  bookings_count INTEGER NOT NULL DEFAULT 0,
  avg_rating REAL NOT NULL DEFAULT 0,
  reviews_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS eq_rental_media (
  media_id INTEGER PRIMARY KEY AUTOINCREMENT,
  equipment_id INTEGER NOT NULL REFERENCES eq_rental_listing(equipment_id) ON DELETE CASCADE,
  media_type TEXT NOT NULL CHECK (media_type IN ('IMAGE', 'VIDEO', 'OWNERSHIP_PROOF', 'REGISTRATION_DOC', 'INSURANCE_DOC')),
  file_url TEXT NOT NULL,
  is_primary INTEGER NOT NULL DEFAULT 0,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS eq_rental_booking (
  booking_id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_code TEXT NOT NULL UNIQUE,
  equipment_id INTEGER NOT NULL REFERENCES eq_rental_listing(equipment_id) ON DELETE CASCADE,
  renter_user_id INTEGER NOT NULL REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  owner_user_id INTEGER NOT NULL REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,

  rental_date TEXT NOT NULL,
  start_time TEXT NOT NULL DEFAULT '08:00',
  end_time TEXT NOT NULL DEFAULT '12:00',
  duration_value REAL NOT NULL DEFAULT 1,
  duration_unit TEXT NOT NULL DEFAULT 'HOUR' CHECK (duration_unit IN ('HOUR', 'DAY', 'ACRE', 'OPERATION')),

  farm_location TEXT NOT NULL,
  district_id INTEGER NULL REFERENCES mst_district(district_id),
  mandal_id INTEGER NULL REFERENCES mst_mandal(mandal_id),
  village_id INTEGER NULL REFERENCES mst_village(village_id),
  required_service TEXT NULL,
  operator_required INTEGER NOT NULL DEFAULT 0,
  transport_required INTEGER NOT NULL DEFAULT 0,
  additional_instructions TEXT NULL,

  unit_rate REAL NOT NULL DEFAULT 0,
  base_rental_amount REAL NOT NULL DEFAULT 0,
  operator_charge_amount REAL NOT NULL DEFAULT 0,
  transport_charge_amount REAL NOT NULL DEFAULT 0,
  other_charges_amount REAL NOT NULL DEFAULT 0,
  total_rental_charges REAL NOT NULL DEFAULT 0,
  security_deposit_amount REAL NOT NULL DEFAULT 0,
  grand_payable_amount REAL NOT NULL DEFAULT 0,

  booking_status TEXT NOT NULL DEFAULT 'REQUESTED' CHECK (booking_status IN ('REQUESTED', 'ACCEPTED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'REJECTED', 'CANCELLED', 'EXPIRED', 'DISPUTED')),
  payment_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (payment_status IN ('PENDING', 'PARTIAL', 'PAID', 'REFUNDED')),
  renter_handover_confirmed INTEGER NOT NULL DEFAULT 0,
  renter_return_confirmed INTEGER NOT NULL DEFAULT 0,
  owner_handover_confirmed INTEGER NOT NULL DEFAULT 0,

  owner_remarks TEXT NULL,
  cancellation_reason TEXT NULL,
  cancelled_by_user_id INTEGER NULL REFERENCES usr_user_mst(user_id),
  dispute_reason TEXT NULL,
  dispute_resolution_notes TEXT NULL,
  admin_notes TEXT NULL,

  accepted_at TEXT NULL,
  confirmed_at TEXT NULL,
  started_at TEXT NULL,
  completed_at TEXT NULL,
  cancelled_at TEXT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS eq_rental_review (
  review_id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL UNIQUE REFERENCES eq_rental_booking(booking_id) ON DELETE CASCADE,
  equipment_id INTEGER NOT NULL REFERENCES eq_rental_listing(equipment_id) ON DELETE CASCADE,
  reviewer_user_id INTEGER NOT NULL REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  owner_user_id INTEGER NOT NULL REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  owner_rating INTEGER NOT NULL DEFAULT 5 CHECK (owner_rating BETWEEN 1 AND 5),
  review_text TEXT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS eq_rental_status_log (
  log_id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL REFERENCES eq_rental_booking(booking_id) ON DELETE CASCADE,
  from_status TEXT NULL,
  to_status TEXT NOT NULL,
  changed_by_user_id INTEGER NULL REFERENCES usr_user_mst(user_id),
  remarks TEXT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_eq_listing_cat_dist ON eq_rental_listing(category_id, district_id, listing_status);
CREATE INDEX IF NOT EXISTS idx_eq_listing_owner ON eq_rental_listing(owner_user_id, listing_status);
CREATE INDEX IF NOT EXISTS idx_eq_booking_equip_date ON eq_rental_booking(equipment_id, rental_date, booking_status);
CREATE INDEX IF NOT EXISTS idx_eq_booking_renter ON eq_rental_booking(renter_user_id, booking_status);
CREATE INDEX IF NOT EXISTS idx_eq_booking_owner ON eq_rental_booking(owner_user_id, booking_status);
