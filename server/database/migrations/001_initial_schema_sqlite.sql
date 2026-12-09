-- AgriConnect SQLite Development/Test Mirror Schema
-- Mirrors 001_initial_schema.sql identically for local testing when MySQL is unavailable

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS mst_district (
  district_id INTEGER PRIMARY KEY AUTOINCREMENT,
  district_code TEXT NOT NULL UNIQUE,
  district_name_en TEXT NOT NULL,
  district_name_te TEXT NOT NULL,
  state_name_en TEXT NOT NULL DEFAULT 'Andhra Pradesh',
  state_name_te TEXT NOT NULL DEFAULT 'ఆంధ్రప్రదేశ్',
  center_lat REAL NOT NULL,
  center_lng REAL NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS mst_mandal (
  mandal_id INTEGER PRIMARY KEY AUTOINCREMENT,
  district_id INTEGER NOT NULL REFERENCES mst_district(district_id),
  mandal_code TEXT NOT NULL UNIQUE,
  mandal_name_en TEXT NOT NULL,
  mandal_name_te TEXT NOT NULL,
  center_lat REAL NULL,
  center_lng REAL NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS mst_village (
  village_id INTEGER PRIMARY KEY AUTOINCREMENT,
  mandal_id INTEGER NOT NULL REFERENCES mst_mandal(mandal_id),
  village_code TEXT NOT NULL UNIQUE,
  village_name_en TEXT NOT NULL,
  village_name_te TEXT NOT NULL,
  latitude REAL NULL,
  longitude REAL NULL,
  pincode TEXT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS mst_product_category (
  category_id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_code TEXT NOT NULL UNIQUE,
  category_name_en TEXT NOT NULL,
  category_name_te TEXT NOT NULL,
  description_en TEXT NULL,
  description_te TEXT NULL,
  image_url TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS mst_products (
  product_id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER NOT NULL REFERENCES mst_product_category(category_id),
  product_code TEXT NOT NULL UNIQUE,
  product_name_en TEXT NOT NULL,
  product_name_te TEXT NOT NULL,
  voice_keywords_te TEXT NULL,
  image_url TEXT NOT NULL,
  default_unit_id INTEGER NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS mst_product_variety (
  variety_id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES mst_products(product_id),
  variety_code TEXT NOT NULL UNIQUE,
  variety_name_en TEXT NOT NULL,
  variety_name_te TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS mst_quantity_unit (
  unit_id INTEGER PRIMARY KEY AUTOINCREMENT,
  unit_code TEXT NOT NULL UNIQUE,
  unit_name_en TEXT NOT NULL,
  unit_name_te TEXT NOT NULL,
  kg_multiplier REAL NOT NULL DEFAULT 1.0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS mst_quality_grade (
  grade_id INTEGER PRIMARY KEY AUTOINCREMENT,
  grade_code TEXT NOT NULL UNIQUE,
  grade_name_en TEXT NOT NULL,
  grade_name_te TEXT NOT NULL,
  description_en TEXT NULL,
  description_te TEXT NULL,
  grade_rank INTEGER NOT NULL DEFAULT 1,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS usr_user_mst (
  user_id INTEGER PRIMARY KEY AUTOINCREMENT,
  mobile_number TEXT NOT NULL UNIQUE,
  country_code TEXT NOT NULL DEFAULT '+91',
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('FARMER', 'BUYER', 'AGRI_SELLER', 'FIELD_COORDINATOR', 'ADMIN')),
  password_hash TEXT NULL,
  preferred_language TEXT NOT NULL DEFAULT 'te' CHECK (preferred_language IN ('te', 'en')),
  profile_photo_url TEXT NULL,
  verification_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (verification_status IN ('PENDING', 'UNDER_REVIEW', 'VERIFIED', 'REJECTED')),
  account_status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (account_status IN ('ACTIVE', 'INACTIVE', 'SUSPENDED')),
  assigned_district_id INTEGER NULL REFERENCES mst_district(district_id),
  last_login_at TEXT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS otp_session_t (
  otp_id INTEGER PRIMARY KEY AUTOINCREMENT,
  mobile_number TEXT NOT NULL,
  otp_hash TEXT NOT NULL,
  purpose TEXT NOT NULL DEFAULT 'LOGIN',
  attempts INTEGER NOT NULL DEFAULT 0,
  is_used INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS user_consent_t (
  consent_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL UNIQUE REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  share_phone_with_buyers INTEGER NOT NULL DEFAULT 1,
  share_whatsapp_with_buyers INTEGER NOT NULL DEFAULT 1,
  share_exact_farm_gps INTEGER NOT NULL DEFAULT 1,
  marketing_notifications INTEGER NOT NULL DEFAULT 1,
  terms_accepted INTEGER NOT NULL DEFAULT 1,
  consent_version TEXT NOT NULL DEFAULT '1.0',
  consented_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS mst_role_permission (
  permission_id INTEGER PRIMARY KEY AUTOINCREMENT,
  role TEXT NOT NULL,
  resource_key TEXT NOT NULL,
  can_view INTEGER NOT NULL DEFAULT 0,
  can_create INTEGER NOT NULL DEFAULT 0,
  can_edit INTEGER NOT NULL DEFAULT 0,
  can_delete INTEGER NOT NULL DEFAULT 0,
  can_approve INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (role, resource_key)
);

CREATE TABLE IF NOT EXISTS fcm_device_token_t (
  token_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  device_token TEXT NOT NULL,
  platform TEXT NOT NULL DEFAULT 'ANDROID',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, device_token)
);

CREATE TABLE IF NOT EXISTS farmer_profile_t (
  farmer_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL UNIQUE REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  farmer_category TEXT NOT NULL DEFAULT 'INDIVIDUAL' CHECK (farmer_category IN ('INDIVIDUAL', 'TENANT', 'FPO', 'COOPERATIVE')),
  fpo_or_coop_name TEXT NULL,
  district_id INTEGER NOT NULL REFERENCES mst_district(district_id),
  mandal_id INTEGER NOT NULL REFERENCES mst_mandal(mandal_id),
  village_id INTEGER NOT NULL REFERENCES mst_village(village_id),
  address_line TEXT NULL,
  latitude REAL NULL,
  longitude REAL NULL,
  whatsapp_number TEXT NULL,
  total_land_acres REAL NULL,
  profile_completed INTEGER NOT NULL DEFAULT 0,
  verified_by_coordinator_id INTEGER NULL REFERENCES usr_user_mst(user_id),
  verified_at TEXT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS farmer_farm_details_t (
  farm_id INTEGER PRIMARY KEY AUTOINCREMENT,
  farmer_id INTEGER NOT NULL REFERENCES farmer_profile_t(farmer_id) ON DELETE CASCADE,
  farm_name TEXT NOT NULL,
  district_id INTEGER NOT NULL REFERENCES mst_district(district_id),
  mandal_id INTEGER NOT NULL REFERENCES mst_mandal(mandal_id),
  village_id INTEGER NOT NULL REFERENCES mst_village(village_id),
  survey_number TEXT NULL,
  area_acres REAL NULL,
  irrigation_type TEXT NOT NULL DEFAULT 'CANAL',
  soil_type TEXT NULL,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  is_primary INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS buyer_profile_t (
  buyer_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL UNIQUE REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  business_name TEXT NOT NULL,
  buyer_category TEXT NOT NULL,
  gst_or_license_no TEXT NULL,
  district_id INTEGER NOT NULL REFERENCES mst_district(district_id),
  mandal_id INTEGER NULL REFERENCES mst_mandal(mandal_id),
  address_line TEXT NOT NULL,
  latitude REAL NULL,
  longitude REAL NULL,
  whatsapp_number TEXT NULL,
  preferred_product_ids TEXT NULL,
  profile_completed INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS farmer_product_listing_t (
  listing_id INTEGER PRIMARY KEY AUTOINCREMENT,
  farmer_id INTEGER NOT NULL REFERENCES farmer_profile_t(farmer_id) ON DELETE CASCADE,
  farm_id INTEGER NULL REFERENCES farmer_farm_details_t(farm_id),
  category_id INTEGER NOT NULL REFERENCES mst_product_category(category_id),
  product_id INTEGER NOT NULL REFERENCES mst_products(product_id),
  variety_id INTEGER NULL REFERENCES mst_product_variety(variety_id),
  custom_variety_text TEXT NULL,
  milk_capacity_liters REAL NULL,
  pregnancy_months INTEGER NULL,
  calving_number INTEGER NULL,
  purpose_of_sale TEXT NULL,
  animal_age REAL NULL,
  animal_age_unit TEXT NULL,
  animal_gender TEXT NULL,
  price_negotiable INTEGER NOT NULL DEFAULT 0,
  vaccination_status TEXT NULL,
  health_notes TEXT NULL,
  video_url TEXT NULL,
  total_quantity REAL NOT NULL,
  available_quantity REAL NOT NULL,
  unit_id INTEGER NOT NULL REFERENCES mst_quantity_unit(unit_id),
  expected_price REAL NOT NULL,
  price_unit_id INTEGER NOT NULL REFERENCES mst_quantity_unit(unit_id),
  harvest_status TEXT NOT NULL CHECK (harvest_status IN ('UPCOMING', 'READY_FOR_HARVEST', 'ALREADY_HARVESTED')),
  expected_harvest_date TEXT NOT NULL,
  grade_id INTEGER NOT NULL REFERENCES mst_quality_grade(grade_id),
  delivery_option TEXT NOT NULL DEFAULT 'FARM_PICKUP',
  description_text TEXT NULL,
  voice_note_transcript TEXT NULL,
  district_id INTEGER NOT NULL REFERENCES mst_district(district_id),
  mandal_id INTEGER NOT NULL REFERENCES mst_mandal(mandal_id),
  village_id INTEGER NOT NULL REFERENCES mst_village(village_id),
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  listing_status TEXT NOT NULL DEFAULT 'ACTIVE',
  approval_remarks TEXT NULL,
  approved_by INTEGER NULL REFERENCES usr_user_mst(user_id),
  approved_at TEXT NULL,
  views_count INTEGER NOT NULL DEFAULT 0,
  enquiries_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS farmer_listing_media_t (
  media_id INTEGER PRIMARY KEY AUTOINCREMENT,
  listing_id INTEGER NOT NULL REFERENCES farmer_product_listing_t(listing_id) ON DELETE CASCADE,
  media_type TEXT NOT NULL DEFAULT 'IMAGE',
  file_url TEXT NOT NULL,
  file_size_bytes INTEGER NULL,
  is_primary INTEGER NOT NULL DEFAULT 0,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS listing_history_t (
  history_id INTEGER PRIMARY KEY AUTOINCREMENT,
  listing_id INTEGER NOT NULL REFERENCES farmer_product_listing_t(listing_id) ON DELETE CASCADE,
  changed_by_user_id INTEGER NOT NULL REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  change_type TEXT NOT NULL,
  previous_values TEXT NULL,
  new_values TEXT NULL,
  remarks TEXT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS buyer_requirement_t (
  requirement_id INTEGER PRIMARY KEY AUTOINCREMENT,
  buyer_id INTEGER NOT NULL REFERENCES buyer_profile_t(buyer_id) ON DELETE CASCADE,
  category_id INTEGER NOT NULL REFERENCES mst_product_category(category_id),
  product_id INTEGER NOT NULL REFERENCES mst_products(product_id),
  variety_id INTEGER NULL REFERENCES mst_product_variety(variety_id),
  required_quantity REAL NOT NULL,
  unit_id INTEGER NOT NULL REFERENCES mst_quantity_unit(unit_id),
  min_price REAL NULL,
  max_price REAL NOT NULL,
  price_unit_id INTEGER NOT NULL REFERENCES mst_quantity_unit(unit_id),
  preferred_grade_id INTEGER NULL REFERENCES mst_quality_grade(grade_id),
  required_by_date TEXT NOT NULL,
  delivery_district_id INTEGER NOT NULL REFERENCES mst_district(district_id),
  delivery_location_text TEXT NOT NULL,
  delivery_lat REAL NULL,
  delivery_lng REAL NULL,
  max_distance_km INTEGER NOT NULL DEFAULT 100,
  notes TEXT NULL,
  requirement_status TEXT NOT NULL DEFAULT 'OPEN',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS buyer_listing_enquiry_t (
  enquiry_id INTEGER PRIMARY KEY AUTOINCREMENT,
  listing_id INTEGER NOT NULL REFERENCES farmer_product_listing_t(listing_id) ON DELETE CASCADE,
  buyer_id INTEGER NOT NULL REFERENCES buyer_profile_t(buyer_id) ON DELETE CASCADE,
  farmer_id INTEGER NOT NULL REFERENCES farmer_profile_t(farmer_id) ON DELETE CASCADE,
  requested_quantity REAL NOT NULL,
  unit_id INTEGER NOT NULL REFERENCES mst_quantity_unit(unit_id),
  offered_price REAL NULL,
  message_text TEXT NULL,
  preferred_contact_mode TEXT NOT NULL DEFAULT 'CALL',
  enquiry_status TEXT NOT NULL DEFAULT 'NEW',
  farmer_response_note TEXT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS buyer_favourite_t (
  favourite_id INTEGER PRIMARY KEY AUTOINCREMENT,
  buyer_id INTEGER NOT NULL REFERENCES buyer_profile_t(buyer_id) ON DELETE CASCADE,
  listing_id INTEGER NULL REFERENCES farmer_product_listing_t(listing_id) ON DELETE CASCADE,
  farmer_id INTEGER NULL REFERENCES farmer_profile_t(farmer_id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (buyer_id, listing_id)
);

CREATE TABLE IF NOT EXISTS buyer_contact_log_t (
  contact_log_id INTEGER PRIMARY KEY AUTOINCREMENT,
  buyer_id INTEGER NOT NULL REFERENCES buyer_profile_t(buyer_id) ON DELETE CASCADE,
  farmer_id INTEGER NOT NULL REFERENCES farmer_profile_t(farmer_id) ON DELETE CASCADE,
  listing_id INTEGER NULL REFERENCES farmer_product_listing_t(listing_id) ON DELETE SET NULL,
  enquiry_id INTEGER NULL REFERENCES buyer_listing_enquiry_t(enquiry_id) ON DELETE SET NULL,
  contact_channel TEXT NOT NULL,
  initiated_by TEXT NOT NULL DEFAULT 'BUYER',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS notification_t (
  notification_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  notification_type TEXT NOT NULL,
  title_en TEXT NOT NULL,
  title_te TEXT NOT NULL,
  body_en TEXT NOT NULL,
  body_te TEXT NOT NULL,
  reference_type TEXT NULL,
  reference_id INTEGER NULL,
  is_read INTEGER NOT NULL DEFAULT 0,
  push_sent INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS user_verification_t (
  verification_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  verification_type TEXT NOT NULL,
  document_type TEXT NULL,
  document_number_masked TEXT NULL,
  document_url TEXT NULL,
  assigned_coordinator_id INTEGER NULL REFERENCES usr_user_mst(user_id),
  verification_status TEXT NOT NULL DEFAULT 'PENDING',
  reviewer_notes TEXT NULL,
  reviewed_by INTEGER NULL REFERENCES usr_user_mst(user_id),
  reviewed_at TEXT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS complaint_t (
  complaint_id INTEGER PRIMARY KEY AUTOINCREMENT,
  reporter_user_id INTEGER NOT NULL REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  reported_user_id INTEGER NULL REFERENCES usr_user_mst(user_id),
  listing_id INTEGER NULL REFERENCES farmer_product_listing_t(listing_id),
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  complaint_status TEXT NOT NULL DEFAULT 'OPEN',
  resolution_notes TEXT NULL,
  resolved_by INTEGER NULL REFERENCES usr_user_mst(user_id),
  resolved_at TEXT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS admin_action_log_t (
  log_id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_user_id INTEGER NOT NULL REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  actor_role TEXT NOT NULL,
  action_type TEXT NOT NULL,
  target_table TEXT NOT NULL,
  target_id INTEGER NULL,
  details_json TEXT NULL,
  ip_address TEXT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
