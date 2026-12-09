-- AgriConnect MySQL Relational Database Schema
-- Initial Launch: Guntur, Krishna, and Bapatla Districts, Andhra Pradesh, India
-- Engine: InnoDB | Charset: utf8mb4 (Full Telugu & English Unicode support)

CREATE DATABASE IF NOT EXISTS agriconnect_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE agriconnect_db;

-- ============================================================================
-- 1. MASTER LOCATION TABLES (District -> Mandal -> Village)
-- ============================================================================

CREATE TABLE IF NOT EXISTS mst_district (
  district_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  district_code VARCHAR(20) NOT NULL UNIQUE,
  district_name_en VARCHAR(100) NOT NULL,
  district_name_te VARCHAR(150) NOT NULL,
  state_name_en VARCHAR(100) NOT NULL DEFAULT 'Andhra Pradesh',
  state_name_te VARCHAR(150) NOT NULL DEFAULT 'ఆంధ్రప్రదేశ్',
  center_lat DECIMAL(10, 7) NOT NULL,
  center_lng DECIMAL(10, 7) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_district_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mst_mandal (
  mandal_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  district_id INT UNSIGNED NOT NULL,
  mandal_code VARCHAR(30) NOT NULL UNIQUE,
  mandal_name_en VARCHAR(120) NOT NULL,
  mandal_name_te VARCHAR(150) NOT NULL,
  center_lat DECIMAL(10, 7) NULL,
  center_lng DECIMAL(10, 7) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_mandal_district FOREIGN KEY (district_id) REFERENCES mst_district(district_id) ON DELETE RESTRICT,
  INDEX idx_mandal_district (district_id, is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mst_village (
  village_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  mandal_id INT UNSIGNED NOT NULL,
  village_code VARCHAR(30) NOT NULL UNIQUE,
  village_name_en VARCHAR(120) NOT NULL,
  village_name_te VARCHAR(150) NOT NULL,
  latitude DECIMAL(10, 7) NULL,
  longitude DECIMAL(10, 7) NULL,
  pincode VARCHAR(10) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_village_mandal FOREIGN KEY (mandal_id) REFERENCES mst_mandal(mandal_id) ON DELETE RESTRICT,
  INDEX idx_village_mandal (mandal_id, is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 2. MASTER PRODUCT, UNIT & QUALITY TABLES
-- ============================================================================

CREATE TABLE IF NOT EXISTS mst_product_category (
  category_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category_code VARCHAR(40) NOT NULL UNIQUE,
  category_name_en VARCHAR(100) NOT NULL,
  category_name_te VARCHAR(150) NOT NULL,
  description_en VARCHAR(255) NULL,
  description_te VARCHAR(255) NULL,
  image_url VARCHAR(500) NOT NULL,
  display_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_category_order (is_active, display_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mst_products (
  product_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category_id INT UNSIGNED NOT NULL,
  product_code VARCHAR(50) NOT NULL UNIQUE,
  product_name_en VARCHAR(120) NOT NULL,
  product_name_te VARCHAR(150) NOT NULL,
  voice_keywords_te TEXT NULL,
  image_url VARCHAR(500) NOT NULL,
  default_unit_id INT UNSIGNED NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_product_category FOREIGN KEY (category_id) REFERENCES mst_product_category(category_id) ON DELETE RESTRICT,
  INDEX idx_product_category (category_id, is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mst_product_variety (
  variety_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id INT UNSIGNED NOT NULL,
  variety_code VARCHAR(50) NOT NULL UNIQUE,
  variety_name_en VARCHAR(120) NOT NULL,
  variety_name_te VARCHAR(150) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_variety_product FOREIGN KEY (product_id) REFERENCES mst_products(product_id) ON DELETE RESTRICT,
  INDEX idx_variety_product (product_id, is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mst_quantity_unit (
  unit_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  unit_code VARCHAR(20) NOT NULL UNIQUE,
  unit_name_en VARCHAR(50) NOT NULL,
  unit_name_te VARCHAR(80) NOT NULL,
  kg_multiplier DECIMAL(12, 4) NOT NULL DEFAULT 1.0000,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mst_quality_grade (
  grade_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  grade_code VARCHAR(20) NOT NULL UNIQUE,
  grade_name_en VARCHAR(60) NOT NULL,
  grade_name_te VARCHAR(100) NOT NULL,
  description_en VARCHAR(255) NULL,
  description_te VARCHAR(255) NULL,
  grade_rank INT NOT NULL DEFAULT 1,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 3. USERS, AUTHENTICATION, ROLES & CONSENT TABLES
-- ============================================================================

CREATE TABLE IF NOT EXISTS usr_user_mst (
  user_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  mobile_number VARCHAR(15) NOT NULL UNIQUE,
  country_code VARCHAR(6) NOT NULL DEFAULT '+91',
  full_name VARCHAR(150) NOT NULL,
  role ENUM('FARMER', 'BUYER', 'FIELD_COORDINATOR', 'ADMIN') NOT NULL,
  password_hash VARCHAR(255) NULL,
  preferred_language ENUM('te', 'en') NOT NULL DEFAULT 'te',
  profile_photo_url VARCHAR(500) NULL,
  verification_status ENUM('PENDING', 'UNDER_REVIEW', 'VERIFIED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
  account_status ENUM('ACTIVE', 'INACTIVE', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
  assigned_district_id INT UNSIGNED NULL,
  last_login_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_user_district FOREIGN KEY (assigned_district_id) REFERENCES mst_district(district_id) ON DELETE SET NULL,
  INDEX idx_user_role_status (role, account_status),
  INDEX idx_user_verification (verification_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS otp_session_t (
  otp_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  mobile_number VARCHAR(15) NOT NULL,
  otp_hash VARCHAR(255) NOT NULL,
  purpose ENUM('LOGIN', 'REGISTER', 'VERIFY_PHONE') NOT NULL DEFAULT 'LOGIN',
  attempts INT NOT NULL DEFAULT 0,
  is_used TINYINT(1) NOT NULL DEFAULT 0,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_otp_mobile_created (mobile_number, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_consent_t (
  consent_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  share_phone_with_buyers TINYINT(1) NOT NULL DEFAULT 1,
  share_whatsapp_with_buyers TINYINT(1) NOT NULL DEFAULT 1,
  share_exact_farm_gps TINYINT(1) NOT NULL DEFAULT 1,
  marketing_notifications TINYINT(1) NOT NULL DEFAULT 1,
  terms_accepted TINYINT(1) NOT NULL DEFAULT 1,
  consent_version VARCHAR(20) NOT NULL DEFAULT '1.0',
  consented_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_consent_user FOREIGN KEY (user_id) REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  UNIQUE KEY uq_consent_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mst_role_permission (
  permission_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  role ENUM('FARMER', 'BUYER', 'FIELD_COORDINATOR', 'ADMIN') NOT NULL,
  resource_key VARCHAR(80) NOT NULL,
  can_view TINYINT(1) NOT NULL DEFAULT 0,
  can_create TINYINT(1) NOT NULL DEFAULT 0,
  can_edit TINYINT(1) NOT NULL DEFAULT 0,
  can_delete TINYINT(1) NOT NULL DEFAULT 0,
  can_approve TINYINT(1) NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_role_resource (role, resource_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fcm_device_token_t (
  token_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  device_token VARCHAR(500) NOT NULL,
  platform ENUM('ANDROID', 'IOS', 'WEB') NOT NULL DEFAULT 'ANDROID',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_fcm_user FOREIGN KEY (user_id) REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  UNIQUE KEY uq_user_device (user_id, device_token(191))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 4. FARMER & BUYER PROFILES AND FARM DETAILS
-- ============================================================================

CREATE TABLE IF NOT EXISTS farmer_profile_t (
  farmer_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL UNIQUE,
  farmer_category ENUM('INDIVIDUAL', 'TENANT', 'FPO', 'COOPERATIVE') NOT NULL DEFAULT 'INDIVIDUAL',
  fpo_or_coop_name VARCHAR(150) NULL,
  district_id INT UNSIGNED NOT NULL,
  mandal_id INT UNSIGNED NOT NULL,
  village_id INT UNSIGNED NOT NULL,
  address_line VARCHAR(255) NULL,
  latitude DECIMAL(10, 7) NULL,
  longitude DECIMAL(10, 7) NULL,
  whatsapp_number VARCHAR(15) NULL,
  total_land_acres DECIMAL(8, 2) NULL,
  profile_completed TINYINT(1) NOT NULL DEFAULT 0,
  verified_by_coordinator_id BIGINT UNSIGNED NULL,
  verified_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_farmer_user FOREIGN KEY (user_id) REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_farmer_district FOREIGN KEY (district_id) REFERENCES mst_district(district_id),
  CONSTRAINT fk_farmer_mandal FOREIGN KEY (mandal_id) REFERENCES mst_mandal(mandal_id),
  CONSTRAINT fk_farmer_village FOREIGN KEY (village_id) REFERENCES mst_village(village_id),
  CONSTRAINT fk_farmer_verifier FOREIGN KEY (verified_by_coordinator_id) REFERENCES usr_user_mst(user_id) ON DELETE SET NULL,
  INDEX idx_farmer_location (district_id, mandal_id, village_id),
  INDEX idx_farmer_coords (latitude, longitude)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS farmer_farm_details_t (
  farm_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  farmer_id BIGINT UNSIGNED NOT NULL,
  farm_name VARCHAR(150) NOT NULL,
  district_id INT UNSIGNED NOT NULL,
  mandal_id INT UNSIGNED NOT NULL,
  village_id INT UNSIGNED NOT NULL,
  survey_number VARCHAR(60) NULL,
  area_acres DECIMAL(8, 2) NULL,
  irrigation_type ENUM('CANAL', 'BOREWELL', 'DRIP', 'RAINFED', 'OTHER') NOT NULL DEFAULT 'CANAL',
  soil_type VARCHAR(80) NULL,
  latitude DECIMAL(10, 7) NOT NULL,
  longitude DECIMAL(10, 7) NOT NULL,
  is_primary TINYINT(1) NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_farm_farmer FOREIGN KEY (farmer_id) REFERENCES farmer_profile_t(farmer_id) ON DELETE CASCADE,
  CONSTRAINT fk_farm_district FOREIGN KEY (district_id) REFERENCES mst_district(district_id),
  CONSTRAINT fk_farm_mandal FOREIGN KEY (mandal_id) REFERENCES mst_mandal(mandal_id),
  CONSTRAINT fk_farm_village FOREIGN KEY (village_id) REFERENCES mst_village(village_id),
  INDEX idx_farm_farmer (farmer_id, is_active),
  INDEX idx_farm_coords (latitude, longitude)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS buyer_profile_t (
  buyer_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL UNIQUE,
  business_name VARCHAR(180) NOT NULL,
  buyer_category ENUM('WHOLESALER', 'RETAILER', 'MILLER', 'EXPORTER', 'AGGREGATOR', 'PROCESSOR', 'RETAIL_CHAIN') NOT NULL,
  gst_or_license_no VARCHAR(50) NULL,
  district_id INT UNSIGNED NOT NULL,
  mandal_id INT UNSIGNED NULL,
  address_line VARCHAR(255) NOT NULL,
  latitude DECIMAL(10, 7) NULL,
  longitude DECIMAL(10, 7) NULL,
  whatsapp_number VARCHAR(15) NULL,
  preferred_product_ids JSON NULL,
  profile_completed TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_buyer_user FOREIGN KEY (user_id) REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_buyer_district FOREIGN KEY (district_id) REFERENCES mst_district(district_id),
  CONSTRAINT fk_buyer_mandal FOREIGN KEY (mandal_id) REFERENCES mst_mandal(mandal_id) ON DELETE SET NULL,
  INDEX idx_buyer_district_cat (district_id, buyer_category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 5. PRODUCT LISTINGS, MEDIA & LISTING HISTORY
-- ============================================================================

CREATE TABLE IF NOT EXISTS farmer_product_listing_t (
  listing_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  farmer_id BIGINT UNSIGNED NOT NULL,
  farm_id BIGINT UNSIGNED NULL,
  category_id INT UNSIGNED NOT NULL,
  product_id INT UNSIGNED NOT NULL,
  variety_id INT UNSIGNED NULL,
  custom_variety_text VARCHAR(120) NULL,
  milk_capacity_liters DECIMAL(6, 2) NULL,
  pregnancy_months TINYINT UNSIGNED NULL,
  calving_number TINYINT UNSIGNED NULL,
  purpose_of_sale VARCHAR(40) NULL,
  animal_age DECIMAL(5, 1) NULL,
  animal_age_unit VARCHAR(16) NULL,
  animal_gender VARCHAR(16) NULL,
  price_negotiable TINYINT(1) NOT NULL DEFAULT 0,
  vaccination_status VARCHAR(120) NULL,
  health_notes VARCHAR(500) NULL,
  video_url VARCHAR(500) NULL,
  total_quantity DECIMAL(12, 2) NOT NULL,
  available_quantity DECIMAL(12, 2) NOT NULL,
  unit_id INT UNSIGNED NOT NULL,
  expected_price DECIMAL(12, 2) NOT NULL,
  price_unit_id INT UNSIGNED NOT NULL,
  harvest_status ENUM('UPCOMING', 'READY_FOR_HARVEST', 'ALREADY_HARVESTED') NOT NULL,
  expected_harvest_date DATE NOT NULL,
  grade_id INT UNSIGNED NOT NULL,
  delivery_option ENUM('FARM_PICKUP', 'LOCAL_DELIVERY', 'BOTH') NOT NULL DEFAULT 'FARM_PICKUP',
  description_text TEXT NULL,
  voice_note_transcript TEXT NULL,
  district_id INT UNSIGNED NOT NULL,
  mandal_id INT UNSIGNED NOT NULL,
  village_id INT UNSIGNED NOT NULL,
  latitude DECIMAL(10, 7) NOT NULL,
  longitude DECIMAL(10, 7) NOT NULL,
  listing_status ENUM('DRAFT', 'PENDING_APPROVAL', 'ACTIVE', 'PARTIALLY_SOLD', 'FULLY_SOLD', 'INACTIVE', 'REJECTED') NOT NULL DEFAULT 'ACTIVE',
  approval_remarks VARCHAR(255) NULL,
  approved_by BIGINT UNSIGNED NULL,
  approved_at TIMESTAMP NULL,
  views_count INT UNSIGNED NOT NULL DEFAULT 0,
  enquiries_count INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_listing_farmer FOREIGN KEY (farmer_id) REFERENCES farmer_profile_t(farmer_id) ON DELETE CASCADE,
  CONSTRAINT fk_listing_farm FOREIGN KEY (farm_id) REFERENCES farmer_farm_details_t(farm_id) ON DELETE SET NULL,
  CONSTRAINT fk_listing_category FOREIGN KEY (category_id) REFERENCES mst_product_category(category_id),
  CONSTRAINT fk_listing_product FOREIGN KEY (product_id) REFERENCES mst_products(product_id),
  CONSTRAINT fk_listing_variety FOREIGN KEY (variety_id) REFERENCES mst_product_variety(variety_id) ON DELETE SET NULL,
  CONSTRAINT fk_listing_unit FOREIGN KEY (unit_id) REFERENCES mst_quantity_unit(unit_id),
  CONSTRAINT fk_listing_price_unit FOREIGN KEY (price_unit_id) REFERENCES mst_quantity_unit(unit_id),
  CONSTRAINT fk_listing_grade FOREIGN KEY (grade_id) REFERENCES mst_quality_grade(grade_id),
  CONSTRAINT fk_listing_district FOREIGN KEY (district_id) REFERENCES mst_district(district_id),
  CONSTRAINT fk_listing_mandal FOREIGN KEY (mandal_id) REFERENCES mst_mandal(mandal_id),
  CONSTRAINT fk_listing_village FOREIGN KEY (village_id) REFERENCES mst_village(village_id),
  CONSTRAINT fk_listing_approver FOREIGN KEY (approved_by) REFERENCES usr_user_mst(user_id) ON DELETE SET NULL,
  INDEX idx_listing_search (listing_status, product_id, district_id, harvest_status),
  INDEX idx_listing_farmer (farmer_id, listing_status),
  INDEX idx_listing_price_date (expected_price, expected_harvest_date),
  INDEX idx_listing_coords (latitude, longitude)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS farmer_listing_media_t (
  media_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  listing_id BIGINT UNSIGNED NOT NULL,
  media_type ENUM('IMAGE', 'AUDIO') NOT NULL DEFAULT 'IMAGE',
  file_url VARCHAR(500) NOT NULL,
  file_size_bytes INT UNSIGNED NULL,
  is_primary TINYINT(1) NOT NULL DEFAULT 0,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_media_listing FOREIGN KEY (listing_id) REFERENCES farmer_product_listing_t(listing_id) ON DELETE CASCADE,
  INDEX idx_media_listing (listing_id, display_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS listing_history_t (
  history_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  listing_id BIGINT UNSIGNED NOT NULL,
  changed_by_user_id BIGINT UNSIGNED NOT NULL,
  change_type VARCHAR(50) NOT NULL,
  previous_values JSON NULL,
  new_values JSON NULL,
  remarks VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_history_listing FOREIGN KEY (listing_id) REFERENCES farmer_product_listing_t(listing_id) ON DELETE CASCADE,
  CONSTRAINT fk_history_user FOREIGN KEY (changed_by_user_id) REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  INDEX idx_history_listing (listing_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 6. BUYER REQUIREMENTS, ENQUIRIES, FAVOURITES & CONTACT LOGS
-- ============================================================================

CREATE TABLE IF NOT EXISTS buyer_requirement_t (
  requirement_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  buyer_id BIGINT UNSIGNED NOT NULL,
  category_id INT UNSIGNED NOT NULL,
  product_id INT UNSIGNED NOT NULL,
  variety_id INT UNSIGNED NULL,
  required_quantity DECIMAL(12, 2) NOT NULL,
  unit_id INT UNSIGNED NOT NULL,
  min_price DECIMAL(12, 2) NULL,
  max_price DECIMAL(12, 2) NOT NULL,
  price_unit_id INT UNSIGNED NOT NULL,
  preferred_grade_id INT UNSIGNED NULL,
  required_by_date DATE NOT NULL,
  delivery_district_id INT UNSIGNED NOT NULL,
  delivery_location_text VARCHAR(255) NOT NULL,
  delivery_lat DECIMAL(10, 7) NULL,
  delivery_lng DECIMAL(10, 7) NULL,
  max_distance_km INT NOT NULL DEFAULT 100,
  notes TEXT NULL,
  requirement_status ENUM('OPEN', 'FULFILLED', 'EXPIRED', 'CANCELLED') NOT NULL DEFAULT 'OPEN',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_req_buyer FOREIGN KEY (buyer_id) REFERENCES buyer_profile_t(buyer_id) ON DELETE CASCADE,
  CONSTRAINT fk_req_category FOREIGN KEY (category_id) REFERENCES mst_product_category(category_id),
  CONSTRAINT fk_req_product FOREIGN KEY (product_id) REFERENCES mst_products(product_id),
  CONSTRAINT fk_req_variety FOREIGN KEY (variety_id) REFERENCES mst_product_variety(variety_id) ON DELETE SET NULL,
  CONSTRAINT fk_req_unit FOREIGN KEY (unit_id) REFERENCES mst_quantity_unit(unit_id),
  CONSTRAINT fk_req_price_unit FOREIGN KEY (price_unit_id) REFERENCES mst_quantity_unit(unit_id),
  CONSTRAINT fk_req_grade FOREIGN KEY (preferred_grade_id) REFERENCES mst_quality_grade(grade_id) ON DELETE SET NULL,
  CONSTRAINT fk_req_district FOREIGN KEY (delivery_district_id) REFERENCES mst_district(district_id),
  INDEX idx_req_matching (requirement_status, product_id, delivery_district_id),
  INDEX idx_req_buyer (buyer_id, requirement_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS buyer_listing_enquiry_t (
  enquiry_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  listing_id BIGINT UNSIGNED NOT NULL,
  buyer_id BIGINT UNSIGNED NOT NULL,
  farmer_id BIGINT UNSIGNED NOT NULL,
  requested_quantity DECIMAL(12, 2) NOT NULL,
  unit_id INT UNSIGNED NOT NULL,
  offered_price DECIMAL(12, 2) NULL,
  message_text TEXT NULL,
  preferred_contact_mode ENUM('CALL', 'WHATSAPP', 'IN_APP') NOT NULL DEFAULT 'CALL',
  enquiry_status ENUM('NEW', 'VIEWED', 'CONTACTED', 'NEGOTIATING', 'CLOSED', 'CANCELLED') NOT NULL DEFAULT 'NEW',
  farmer_response_note VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_enq_listing FOREIGN KEY (listing_id) REFERENCES farmer_product_listing_t(listing_id) ON DELETE CASCADE,
  CONSTRAINT fk_enq_buyer FOREIGN KEY (buyer_id) REFERENCES buyer_profile_t(buyer_id) ON DELETE CASCADE,
  CONSTRAINT fk_enq_farmer FOREIGN KEY (farmer_id) REFERENCES farmer_profile_t(farmer_id) ON DELETE CASCADE,
  CONSTRAINT fk_enq_unit FOREIGN KEY (unit_id) REFERENCES mst_quantity_unit(unit_id),
  INDEX idx_enq_farmer (farmer_id, enquiry_status, created_at),
  INDEX idx_enq_buyer (buyer_id, created_at),
  INDEX idx_enq_listing (listing_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS buyer_favourite_t (
  favourite_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  buyer_id BIGINT UNSIGNED NOT NULL,
  listing_id BIGINT UNSIGNED NULL,
  farmer_id BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_fav_buyer FOREIGN KEY (buyer_id) REFERENCES buyer_profile_t(buyer_id) ON DELETE CASCADE,
  CONSTRAINT fk_fav_listing FOREIGN KEY (listing_id) REFERENCES farmer_product_listing_t(listing_id) ON DELETE CASCADE,
  CONSTRAINT fk_fav_farmer FOREIGN KEY (farmer_id) REFERENCES farmer_profile_t(farmer_id) ON DELETE CASCADE,
  UNIQUE KEY uq_fav_buyer_listing (buyer_id, listing_id),
  INDEX idx_fav_buyer_farmer (buyer_id, farmer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS buyer_contact_log_t (
  contact_log_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  buyer_id BIGINT UNSIGNED NOT NULL,
  farmer_id BIGINT UNSIGNED NOT NULL,
  listing_id BIGINT UNSIGNED NULL,
  enquiry_id BIGINT UNSIGNED NULL,
  contact_channel ENUM('CALL', 'WHATSAPP', 'VIEW_PHONE') NOT NULL,
  initiated_by ENUM('BUYER', 'FARMER') NOT NULL DEFAULT 'BUYER',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cl_buyer FOREIGN KEY (buyer_id) REFERENCES buyer_profile_t(buyer_id) ON DELETE CASCADE,
  CONSTRAINT fk_cl_farmer FOREIGN KEY (farmer_id) REFERENCES farmer_profile_t(farmer_id) ON DELETE CASCADE,
  CONSTRAINT fk_cl_listing FOREIGN KEY (listing_id) REFERENCES farmer_product_listing_t(listing_id) ON DELETE SET NULL,
  CONSTRAINT fk_cl_enquiry FOREIGN KEY (enquiry_id) REFERENCES buyer_listing_enquiry_t(enquiry_id) ON DELETE SET NULL,
  INDEX idx_cl_farmer_date (farmer_id, created_at),
  INDEX idx_cl_buyer_date (buyer_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 7. NOTIFICATIONS, VERIFICATION, COMPLAINTS & AUDIT LOGS
-- ============================================================================

CREATE TABLE IF NOT EXISTS notification_t (
  notification_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  notification_type ENUM('MATCH_FOUND', 'NEW_ENQUIRY', 'ENQUIRY_UPDATE', 'VERIFICATION_STATUS', 'LISTING_APPROVAL', 'SYSTEM') NOT NULL,
  title_en VARCHAR(180) NOT NULL,
  title_te VARCHAR(220) NOT NULL,
  body_en TEXT NOT NULL,
  body_te TEXT NOT NULL,
  reference_type VARCHAR(50) NULL,
  reference_id BIGINT UNSIGNED NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  push_sent TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  INDEX idx_notif_user_read (user_id, is_read, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_verification_t (
  verification_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  verification_type ENUM('FARMER_KYC', 'BUYER_BUSINESS', 'FIELD_VISIT') NOT NULL,
  document_type VARCHAR(60) NULL,
  document_number_masked VARCHAR(60) NULL,
  document_url VARCHAR(500) NULL,
  assigned_coordinator_id BIGINT UNSIGNED NULL,
  verification_status ENUM('PENDING', 'UNDER_REVIEW', 'VERIFIED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
  reviewer_notes TEXT NULL,
  reviewed_by BIGINT UNSIGNED NULL,
  reviewed_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_verif_user FOREIGN KEY (user_id) REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_verif_coord FOREIGN KEY (assigned_coordinator_id) REFERENCES usr_user_mst(user_id) ON DELETE SET NULL,
  CONSTRAINT fk_verif_reviewer FOREIGN KEY (reviewed_by) REFERENCES usr_user_mst(user_id) ON DELETE SET NULL,
  INDEX idx_verif_status (verification_status, verification_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS complaint_t (
  complaint_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reporter_user_id BIGINT UNSIGNED NOT NULL,
  reported_user_id BIGINT UNSIGNED NULL,
  listing_id BIGINT UNSIGNED NULL,
  category ENUM('FAKE_LISTING', 'PRICE_MISMATCH', 'QUALITY_ISSUE', 'ABUSE', 'SPAM', 'OTHER') NOT NULL,
  description TEXT NOT NULL,
  complaint_status ENUM('OPEN', 'IN_PROGRESS', 'RESOLVED', 'DISMISSED') NOT NULL DEFAULT 'OPEN',
  resolution_notes TEXT NULL,
  resolved_by BIGINT UNSIGNED NULL,
  resolved_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_comp_reporter FOREIGN KEY (reporter_user_id) REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_comp_reported FOREIGN KEY (reported_user_id) REFERENCES usr_user_mst(user_id) ON DELETE SET NULL,
  CONSTRAINT fk_comp_listing FOREIGN KEY (listing_id) REFERENCES farmer_product_listing_t(listing_id) ON DELETE SET NULL,
  CONSTRAINT fk_comp_resolver FOREIGN KEY (resolved_by) REFERENCES usr_user_mst(user_id) ON DELETE SET NULL,
  INDEX idx_comp_status (complaint_status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_action_log_t (
  log_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  actor_user_id BIGINT UNSIGNED NOT NULL,
  actor_role ENUM('FARMER', 'BUYER', 'FIELD_COORDINATOR', 'ADMIN') NOT NULL,
  action_type VARCHAR(80) NOT NULL,
  target_table VARCHAR(80) NOT NULL,
  target_id BIGINT UNSIGNED NULL,
  details_json JSON NULL,
  ip_address VARCHAR(60) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_actor FOREIGN KEY (actor_user_id) REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  INDEX idx_audit_actor_date (actor_user_id, created_at),
  INDEX idx_audit_action (action_type, target_table)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
