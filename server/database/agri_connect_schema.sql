-- AgriConnect MySQL Relational Database Schema
-- Initial Launch: Guntur, Krishna, and Bapatla Districts, Andhra Pradesh, India
-- Engine: InnoDB | Charset: utf8mb4 (Full Telugu & English Unicode support)

CREATE DATABASE IF NOT EXISTS agri_connect
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE agri_connect;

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


-- AI Digital Farming Assistant Module - MySQL Migration (002)
USE agri_connect;

CREATE TABLE IF NOT EXISTS crop_disease_master (
  disease_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  disease_code VARCHAR(60) NOT NULL UNIQUE,
  product_id INT UNSIGNED NULL,
  name_en VARCHAR(180) NOT NULL,
  name_te VARCHAR(200) NOT NULL,
  name_hi VARCHAR(200) NOT NULL,
  pathogen_type VARCHAR(50) NOT NULL DEFAULT 'FUNGAL',
  description_en TEXT NOT NULL,
  description_te TEXT NOT NULL,
  description_hi TEXT NOT NULL,
  symptoms_en TEXT NOT NULL,
  symptoms_te TEXT NOT NULL,
  symptoms_hi TEXT NOT NULL,
  causes_en TEXT NOT NULL,
  causes_te TEXT NOT NULL,
  causes_hi TEXT NOT NULL,
  preventive_measures_en TEXT NOT NULL,
  preventive_measures_te TEXT NOT NULL,
  preventive_measures_hi TEXT NOT NULL,
  next_steps_en TEXT NOT NULL,
  next_steps_te TEXT NOT NULL,
  next_steps_hi TEXT NOT NULL,
  severity_default VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
  model_label VARCHAR(120) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_ai_disease_product FOREIGN KEY (product_id) REFERENCES mst_products(product_id) ON DELETE SET NULL,
  INDEX idx_disease_crop (product_id, is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS crop_pest_master (
  pest_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  pest_code VARCHAR(60) NOT NULL UNIQUE,
  product_id INT UNSIGNED NULL,
  name_en VARCHAR(180) NOT NULL,
  name_te VARCHAR(200) NOT NULL,
  name_hi VARCHAR(200) NOT NULL,
  scientific_name VARCHAR(150) NULL,
  symptoms_en TEXT NOT NULL,
  symptoms_te TEXT NOT NULL,
  symptoms_hi TEXT NOT NULL,
  potential_damage_en TEXT NOT NULL,
  potential_damage_te TEXT NOT NULL,
  potential_damage_hi TEXT NOT NULL,
  ipm_recommendations_en TEXT NOT NULL,
  ipm_recommendations_te TEXT NOT NULL,
  ipm_recommendations_hi TEXT NOT NULL,
  preventive_measures_en TEXT NOT NULL,
  preventive_measures_te TEXT NOT NULL,
  preventive_measures_hi TEXT NOT NULL,
  severity_default VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
  model_label VARCHAR(120) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_ai_pest_product FOREIGN KEY (product_id) REFERENCES mst_products(product_id) ON DELETE SET NULL,
  INDEX idx_pest_crop (product_id, is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS crop_nutrient_deficiency_master (
  deficiency_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  deficiency_code VARCHAR(60) NOT NULL UNIQUE,
  nutrient_symbol VARCHAR(20) NOT NULL,
  product_id INT UNSIGNED NULL,
  name_en VARCHAR(180) NOT NULL,
  name_te VARCHAR(200) NOT NULL,
  name_hi VARCHAR(200) NOT NULL,
  affected_parts_en VARCHAR(255) NOT NULL,
  affected_parts_te VARCHAR(255) NOT NULL,
  affected_parts_hi VARCHAR(255) NOT NULL,
  symptoms_en TEXT NOT NULL,
  symptoms_te TEXT NOT NULL,
  symptoms_hi TEXT NOT NULL,
  testing_advice_en TEXT NOT NULL,
  testing_advice_te TEXT NOT NULL,
  testing_advice_hi TEXT NOT NULL,
  corrective_measures_en TEXT NOT NULL,
  corrective_measures_te TEXT NOT NULL,
  corrective_measures_hi TEXT NOT NULL,
  model_label VARCHAR(120) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_ai_def_product FOREIGN KEY (product_id) REFERENCES mst_products(product_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ai_disease_reports (
  report_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  farmer_id BIGINT UNSIGNED NULL,
  product_id INT UNSIGNED NULL,
  crop_stage VARCHAR(80) NULL,
  symptoms_text TEXT NULL,
  image_url VARCHAR(500) NOT NULL,
  district_id INT UNSIGNED NULL,
  mandal_id INT UNSIGNED NULL,
  village_id INT UNSIGNED NULL,
  latitude DECIMAL(10, 7) NULL,
  longitude DECIMAL(10, 7) NULL,
  language VARCHAR(10) NOT NULL DEFAULT 'te',
  top_disease_id INT UNSIGNED NULL,
  confidence_score DECIMAL(5, 4) NULL,
  severity_level VARCHAR(20) NULL,
  is_low_confidence TINYINT(1) NOT NULL DEFAULT 0,
  requires_expert_review TINYINT(1) NOT NULL DEFAULT 0,
  analysis_status VARCHAR(40) NOT NULL DEFAULT 'COMPLETED',
  advisory_json JSON NULL,
  ai_disclaimer TEXT NOT NULL,
  model_version VARCHAR(80) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_adr_user FOREIGN KEY (user_id) REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_adr_farmer FOREIGN KEY (farmer_id) REFERENCES farmer_profile_t(farmer_id) ON DELETE SET NULL,
  CONSTRAINT fk_adr_product FOREIGN KEY (product_id) REFERENCES mst_products(product_id) ON DELETE SET NULL,
  CONSTRAINT fk_adr_disease FOREIGN KEY (top_disease_id) REFERENCES crop_disease_master(disease_id) ON DELETE SET NULL,
  INDEX idx_adr_user_date (user_id, created_at),
  INDEX idx_adr_loc (district_id, village_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ai_disease_predictions (
  prediction_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  report_id BIGINT UNSIGNED NOT NULL,
  disease_id INT UNSIGNED NULL,
  predicted_label VARCHAR(150) NOT NULL,
  confidence_score DECIMAL(5, 4) NOT NULL,
  rank_order INT NOT NULL DEFAULT 1,
  knowledge_verified TINYINT(1) NOT NULL DEFAULT 0,
  safety_flags_json JSON NULL,
  reviewed_by BIGINT UNSIGNED NULL,
  review_status VARCHAR(40) NOT NULL DEFAULT 'PENDING_REVIEW',
  review_notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_adp_report FOREIGN KEY (report_id) REFERENCES ai_disease_reports(report_id) ON DELETE CASCADE,
  CONSTRAINT fk_adp_disease FOREIGN KEY (disease_id) REFERENCES crop_disease_master(disease_id) ON DELETE SET NULL,
  CONSTRAINT fk_adp_reviewer FOREIGN KEY (reviewed_by) REFERENCES usr_user_mst(user_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ai_pest_reports (
  pest_report_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  farmer_id BIGINT UNSIGNED NULL,
  product_id INT UNSIGNED NULL,
  pest_id INT UNSIGNED NULL,
  symptoms_text TEXT NULL,
  image_url VARCHAR(500) NOT NULL,
  district_id INT UNSIGNED NULL,
  latitude DECIMAL(10, 7) NULL,
  longitude DECIMAL(10, 7) NULL,
  language VARCHAR(10) NOT NULL DEFAULT 'te',
  confidence_score DECIMAL(5, 4) NULL,
  severity_level VARCHAR(20) NULL,
  is_low_confidence TINYINT(1) NOT NULL DEFAULT 0,
  requires_expert_review TINYINT(1) NOT NULL DEFAULT 0,
  analysis_status VARCHAR(40) NOT NULL DEFAULT 'COMPLETED',
  advisory_json JSON NULL,
  ai_disclaimer TEXT NOT NULL,
  model_version VARCHAR(80) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_apr_user FOREIGN KEY (user_id) REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_apr_farmer FOREIGN KEY (farmer_id) REFERENCES farmer_profile_t(farmer_id) ON DELETE SET NULL,
  CONSTRAINT fk_apr_product FOREIGN KEY (product_id) REFERENCES mst_products(product_id) ON DELETE SET NULL,
  CONSTRAINT fk_apr_pest FOREIGN KEY (pest_id) REFERENCES crop_pest_master(pest_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ai_nutrient_reports (
  nutrient_report_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  farmer_id BIGINT UNSIGNED NULL,
  product_id INT UNSIGNED NULL,
  deficiency_id INT UNSIGNED NULL,
  crop_stage VARCHAR(80) NULL,
  soil_type VARCHAR(80) NULL,
  symptoms_text TEXT NULL,
  image_url VARCHAR(500) NOT NULL,
  language VARCHAR(10) NOT NULL DEFAULT 'te',
  confidence_score DECIMAL(5, 4) NULL,
  is_low_confidence TINYINT(1) NOT NULL DEFAULT 0,
  analysis_status VARCHAR(40) NOT NULL DEFAULT 'COMPLETED',
  advisory_json JSON NULL,
  soil_test_disclaimer TEXT NOT NULL,
  model_version VARCHAR(80) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_anr_user FOREIGN KEY (user_id) REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_anr_farmer FOREIGN KEY (farmer_id) REFERENCES farmer_profile_t(farmer_id) ON DELETE SET NULL,
  CONSTRAINT fk_anr_product FOREIGN KEY (product_id) REFERENCES mst_products(product_id) ON DELETE SET NULL,
  CONSTRAINT fk_anr_def FOREIGN KEY (deficiency_id) REFERENCES crop_nutrient_deficiency_master(deficiency_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fertilizer_advisories (
  advisory_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  farmer_id BIGINT UNSIGNED NULL,
  product_id INT UNSIGNED NOT NULL,
  variety_id INT UNSIGNED NULL,
  crop_stage VARCHAR(80) NOT NULL,
  soil_type VARCHAR(80) NOT NULL,
  soil_test_json JSON NULL,
  cultivation_area_acres DECIMAL(8, 2) NOT NULL,
  irrigation_method VARCHAR(50) NOT NULL,
  district_id INT UNSIGNED NULL,
  language VARCHAR(10) NOT NULL DEFAULT 'te',
  source_institution VARCHAR(180) NOT NULL,
  advisory_json JSON NOT NULL,
  safety_precautions TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'GENERATED',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_fa_user FOREIGN KEY (user_id) REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_fa_farmer FOREIGN KEY (farmer_id) REFERENCES farmer_profile_t(farmer_id) ON DELETE SET NULL,
  CONSTRAINT fk_fa_product FOREIGN KEY (product_id) REFERENCES mst_products(product_id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS weather_alerts (
  alert_rule_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  district_id INT UNSIGNED NULL,
  alert_type VARCHAR(60) NOT NULL,
  threshold_json JSON NOT NULL,
  severity VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
  title_en VARCHAR(180) NOT NULL,
  title_te VARCHAR(200) NOT NULL,
  title_hi VARCHAR(200) NOT NULL,
  message_en TEXT NOT NULL,
  message_te TEXT NOT NULL,
  message_hi TEXT NOT NULL,
  crop_risk_note_en TEXT NOT NULL,
  crop_risk_note_te TEXT NOT NULL,
  crop_risk_note_hi TEXT NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS farmer_crop_alerts (
  farmer_alert_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  farmer_id BIGINT UNSIGNED NULL,
  district_id INT UNSIGNED NULL,
  product_id INT UNSIGNED NULL,
  alert_rule_id INT UNSIGNED NULL,
  alert_source VARCHAR(60) NOT NULL DEFAULT 'WEATHER_RISK_MODEL',
  alert_type VARCHAR(60) NOT NULL,
  severity VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
  title_en VARCHAR(180) NOT NULL,
  title_te VARCHAR(200) NOT NULL,
  title_hi VARCHAR(200) NOT NULL,
  message_en TEXT NOT NULL,
  message_te TEXT NOT NULL,
  message_hi TEXT NOT NULL,
  observed_weather_json JSON NULL,
  is_acknowledged TINYINT(1) NOT NULL DEFAULT 0,
  acknowledged_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_fca_user FOREIGN KEY (user_id) REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_fca_rule FOREIGN KEY (alert_rule_id) REFERENCES weather_alerts(alert_rule_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS agri_expert_master (
  expert_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NULL,
  full_name VARCHAR(150) NOT NULL,
  qualification VARCHAR(150) NOT NULL,
  specialization_en VARCHAR(180) NOT NULL,
  specialization_te VARCHAR(200) NOT NULL,
  specialization_hi VARCHAR(200) NOT NULL,
  district_id INT UNSIGNED NULL,
  mobile_number VARCHAR(15) NOT NULL,
  languages_csv VARCHAR(60) NOT NULL DEFAULT 'te,en,hi',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_expert_user FOREIGN KEY (user_id) REFERENCES usr_user_mst(user_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS expert_consultation_requests (
  consultation_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  farmer_id BIGINT UNSIGNED NULL,
  product_id INT UNSIGNED NULL,
  related_report_type VARCHAR(40) NULL,
  related_report_id BIGINT UNSIGNED NULL,
  district_id INT UNSIGNED NULL,
  mandal_id INT UNSIGNED NULL,
  village_id INT UNSIGNED NULL,
  latitude DECIMAL(10, 7) NULL,
  longitude DECIMAL(10, 7) NULL,
  issue_title VARCHAR(200) NOT NULL,
  issue_description TEXT NOT NULL,
  photos_json JSON NULL,
  ai_summary_json JSON NULL,
  assigned_expert_id INT UNSIGNED NULL,
  status ENUM('Submitted', 'Under Review', 'Additional Information Required', 'Expert Responded', 'Resolved') NOT NULL DEFAULT 'Submitted',
  priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_ecr_user FOREIGN KEY (user_id) REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_ecr_farmer FOREIGN KEY (farmer_id) REFERENCES farmer_profile_t(farmer_id) ON DELETE SET NULL,
  CONSTRAINT fk_ecr_expert FOREIGN KEY (assigned_expert_id) REFERENCES agri_expert_master(expert_id) ON DELETE SET NULL,
  INDEX idx_ecr_status (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS expert_consultation_responses (
  response_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  consultation_id BIGINT UNSIGNED NOT NULL,
  responder_user_id BIGINT UNSIGNED NOT NULL,
  expert_id INT UNSIGNED NULL,
  verified_diagnosis TEXT NULL,
  diagnosis_corrected TINYINT(1) NOT NULL DEFAULT 0,
  treatment_recommendation TEXT NOT NULL,
  preventive_advice TEXT NULL,
  status_after_response VARCHAR(50) NOT NULL,
  attachment_url VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ecres_req FOREIGN KEY (consultation_id) REFERENCES expert_consultation_requests(consultation_id) ON DELETE CASCADE,
  CONSTRAINT fk_ecres_user FOREIGN KEY (responder_user_id) REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_ecres_expert FOREIGN KEY (expert_id) REFERENCES agri_expert_master(expert_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ai_chat_history (
  chat_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  farmer_id BIGINT UNSIGNED NULL,
  product_id INT UNSIGNED NULL,
  language VARCHAR(10) NOT NULL DEFAULT 'te',
  input_mode VARCHAR(20) NOT NULL DEFAULT 'TEXT',
  user_message TEXT NOT NULL,
  assistant_response TEXT NOT NULL,
  tts_text TEXT NULL,
  context_json JSON NULL,
  knowledge_refs_json JSON NULL,
  safety_disclaimer TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_chat_user FOREIGN KEY (user_id) REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  INDEX idx_chat_user (user_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS agri_knowledge_base (
  kb_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  topic_type VARCHAR(50) NOT NULL,
  product_id INT UNSIGNED NULL,
  reference_code VARCHAR(80) NOT NULL UNIQUE,
  title_en VARCHAR(200) NOT NULL,
  title_te VARCHAR(220) NOT NULL,
  title_hi VARCHAR(220) NOT NULL,
  guidance_en TEXT NOT NULL,
  guidance_te TEXT NOT NULL,
  guidance_hi TEXT NOT NULL,
  dosage_guidance_json JSON NULL,
  safety_precautions_en TEXT NOT NULL,
  safety_precautions_te TEXT NOT NULL,
  safety_precautions_hi TEXT NOT NULL,
  source_authority VARCHAR(200) NOT NULL,
  source_url VARCHAR(400) NULL,
  is_verified TINYINT(1) NOT NULL DEFAULT 1,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_kb_product FOREIGN KEY (product_id) REFERENCES mst_products(product_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- Agricultural Input Seller Module - MySQL Migration (003)
USE agri_connect;

ALTER TABLE usr_user_mst
  MODIFY COLUMN role ENUM('FARMER', 'BUYER', 'AGRI_SELLER', 'FIELD_COORDINATOR', 'ADMIN') NOT NULL;

ALTER TABLE admin_action_log_t
  MODIFY COLUMN actor_role ENUM('FARMER', 'BUYER', 'AGRI_SELLER', 'FIELD_COORDINATOR', 'ADMIN') NOT NULL;

CREATE TABLE IF NOT EXISTS agri_seller_master (
  seller_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL UNIQUE,
  business_name VARCHAR(200) NOT NULL,
  owner_name VARCHAR(150) NOT NULL,
  mobile_number VARCHAR(15) NOT NULL,
  email VARCHAR(160) NULL,
  business_type VARCHAR(60) NOT NULL DEFAULT 'RETAILER',
  gst_number VARCHAR(30) NULL,
  district_id INT UNSIGNED NOT NULL,
  mandal_id INT UNSIGNED NOT NULL,
  village_id INT UNSIGNED NOT NULL,
  shop_address VARCHAR(350) NOT NULL,
  latitude DECIMAL(10, 7) NULL,
  longitude DECIMAL(10, 7) NULL,
  shop_photo_url VARCHAR(500) NULL,
  approval_status ENUM('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'SUSPENDED') NOT NULL DEFAULT 'PENDING',
  approval_remarks TEXT NULL,
  approved_by BIGINT UNSIGNED NULL,
  approved_at TIMESTAMP NULL,
  profile_completed TINYINT(1) NOT NULL DEFAULT 1,
  settings_json JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_asm_user FOREIGN KEY (user_id) REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_asm_dist FOREIGN KEY (district_id) REFERENCES mst_district(district_id),
  CONSTRAINT fk_asm_mandal FOREIGN KEY (mandal_id) REFERENCES mst_mandal(mandal_id),
  CONSTRAINT fk_asm_village FOREIGN KEY (village_id) REFERENCES mst_village(village_id),
  INDEX idx_asm_dist_status (district_id, approval_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS agri_seller_licences (
  licence_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  seller_id BIGINT UNSIGNED NOT NULL,
  licence_type ENUM('SEED', 'FERTILIZER', 'PESTICIDE', 'GENERAL') NOT NULL,
  licence_number VARCHAR(100) NOT NULL,
  issuing_authority VARCHAR(160) NULL,
  valid_from DATE NULL,
  valid_until DATE NOT NULL,
  document_url VARCHAR(500) NULL,
  verification_status ENUM('PENDING', 'VERIFIED', 'REJECTED', 'EXPIRED') NOT NULL DEFAULT 'PENDING',
  reviewer_notes TEXT NULL,
  reviewed_by BIGINT UNSIGNED NULL,
  reviewed_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_asl_seller FOREIGN KEY (seller_id) REFERENCES agri_seller_master(seller_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS agri_product_category (
  category_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category_code VARCHAR(40) NOT NULL UNIQUE,
  name_en VARCHAR(120) NOT NULL,
  name_te VARCHAR(150) NOT NULL,
  description_en VARCHAR(255) NULL,
  description_te VARCHAR(255) NULL,
  display_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS agri_product_master (
  master_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category_id INT UNSIGNED NOT NULL,
  product_code VARCHAR(60) NOT NULL UNIQUE,
  crop_name_en VARCHAR(120) NULL,
  crop_name_te VARCHAR(150) NULL,
  name_en VARCHAR(160) NOT NULL,
  name_te VARCHAR(180) NOT NULL,
  active_ingredient VARCHAR(180) NULL,
  formulation VARCHAR(80) NULL,
  npk_composition VARCHAR(80) NULL,
  target_crop VARCHAR(200) NULL,
  registered_uses TEXT NULL,
  is_approved TINYINT(1) NOT NULL DEFAULT 1,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_apm_cat FOREIGN KEY (category_id) REFERENCES agri_product_category(category_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS agri_product_varieties (
  variety_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  master_id INT UNSIGNED NOT NULL,
  name_en VARCHAR(150) NOT NULL,
  name_te VARCHAR(180) NOT NULL,
  seed_class VARCHAR(60) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_apv_master FOREIGN KEY (master_id) REFERENCES agri_product_master(master_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS agri_product_listings (
  listing_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  seller_id BIGINT UNSIGNED NOT NULL,
  category_id INT UNSIGNED NOT NULL,
  master_id INT UNSIGNED NULL,
  variety_id INT UNSIGNED NULL,
  product_name_en VARCHAR(180) NOT NULL,
  product_name_te VARCHAR(200) NULL,
  crop_name VARCHAR(120) NULL,
  variety_name VARCHAR(120) NULL,
  brand VARCHAR(120) NOT NULL,
  manufacturer VARCHAR(160) NOT NULL,
  seed_class VARCHAR(60) NULL,
  germination_pct DECIMAL(5, 2) NULL,
  purity_pct DECIMAL(5, 2) NULL,
  npk_composition VARCHAR(80) NULL,
  product_type VARCHAR(80) NULL,
  active_ingredient VARCHAR(180) NULL,
  formulation VARCHAR(80) NULL,
  target_crop VARCHAR(200) NULL,
  registered_uses TEXT NULL,
  approved_label_info TEXT NULL,
  equipment_model VARCHAR(120) NULL,
  warranty_months INT NULL,
  pack_size VARCHAR(80) NOT NULL,
  additional_packs_json JSON NULL,
  selling_price DECIMAL(12, 2) NOT NULL,
  available_stock DECIMAL(12, 2) NOT NULL DEFAULT 0,
  low_stock_threshold DECIMAL(12, 2) NOT NULL DEFAULT 10,
  description_text TEXT NULL,
  approval_status ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  approval_remarks TEXT NULL,
  approved_by BIGINT UNSIGNED NULL,
  approved_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_apl_seller FOREIGN KEY (seller_id) REFERENCES agri_seller_master(seller_id) ON DELETE CASCADE,
  CONSTRAINT fk_apl_cat FOREIGN KEY (category_id) REFERENCES agri_product_category(category_id),
  INDEX idx_apl_store (category_id, approval_status, is_active),
  INDEX idx_apl_seller (seller_id, approval_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS agri_product_batches (
  batch_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  listing_id BIGINT UNSIGNED NOT NULL,
  seller_id BIGINT UNSIGNED NOT NULL,
  batch_number VARCHAR(80) NOT NULL,
  mfg_date DATE NULL,
  expiry_date DATE NULL,
  initial_qty DECIMAL(12, 2) NOT NULL,
  remaining_qty DECIMAL(12, 2) NOT NULL,
  licence_id BIGINT UNSIGNED NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_apb_listing FOREIGN KEY (listing_id) REFERENCES agri_product_listings(listing_id) ON DELETE CASCADE,
  CONSTRAINT fk_apb_seller FOREIGN KEY (seller_id) REFERENCES agri_seller_master(seller_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS agri_product_inventory (
  inventory_log_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  listing_id BIGINT UNSIGNED NOT NULL,
  batch_id BIGINT UNSIGNED NULL,
  seller_id BIGINT UNSIGNED NOT NULL,
  movement_type ENUM('OPENING', 'ADD_STOCK', 'ADJUSTMENT', 'ORDER_RESERVED', 'EXPIRED_WRITE_OFF') NOT NULL,
  qty_delta DECIMAL(12, 2) NOT NULL,
  balance_after DECIMAL(12, 2) NOT NULL,
  notes VARCHAR(255) NULL,
  created_by_user_id BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_api_listing FOREIGN KEY (listing_id) REFERENCES agri_product_listings(listing_id) ON DELETE CASCADE,
  CONSTRAINT fk_api_seller FOREIGN KEY (seller_id) REFERENCES agri_seller_master(seller_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS agri_product_images (
  image_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  listing_id BIGINT UNSIGNED NOT NULL,
  image_url VARCHAR(500) NOT NULL,
  is_primary TINYINT(1) NOT NULL DEFAULT 0,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_apimg_listing FOREIGN KEY (listing_id) REFERENCES agri_product_listings(listing_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS agri_farmer_enquiries (
  enquiry_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  farmer_user_id BIGINT UNSIGNED NOT NULL,
  farmer_id BIGINT UNSIGNED NULL,
  seller_id BIGINT UNSIGNED NOT NULL,
  listing_id BIGINT UNSIGNED NOT NULL,
  required_quantity DECIMAL(12, 2) NOT NULL,
  expected_price DECIMAL(12, 2) NULL,
  message_text TEXT NULL,
  seller_response_price DECIMAL(12, 2) NULL,
  seller_response_note TEXT NULL,
  availability_confirmed TINYINT(1) NULL,
  status ENUM('New', 'Viewed', 'Responded', 'Negotiating', 'Converted', 'Closed') NOT NULL DEFAULT 'New',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_afe_farmer_user FOREIGN KEY (farmer_user_id) REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_afe_seller FOREIGN KEY (seller_id) REFERENCES agri_seller_master(seller_id) ON DELETE CASCADE,
  CONSTRAINT fk_afe_listing FOREIGN KEY (listing_id) REFERENCES agri_product_listings(listing_id) ON DELETE CASCADE,
  INDEX idx_afe_seller (seller_id, status),
  INDEX idx_afe_farmer (farmer_user_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS agri_orders (
  order_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_number VARCHAR(40) NOT NULL UNIQUE,
  farmer_user_id BIGINT UNSIGNED NOT NULL,
  farmer_id BIGINT UNSIGNED NULL,
  seller_id BIGINT UNSIGNED NOT NULL,
  enquiry_id BIGINT UNSIGNED NULL,
  total_amount DECIMAL(12, 2) NOT NULL,
  order_status ENUM('CONFIRMED', 'DISPATCHED', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'CONFIRMED',
  payment_mode VARCHAR(40) NOT NULL DEFAULT 'PAY_AT_SHOP',
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_ao_user FOREIGN KEY (farmer_user_id) REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_ao_seller FOREIGN KEY (seller_id) REFERENCES agri_seller_master(seller_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS agri_order_items (
  order_item_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT UNSIGNED NOT NULL,
  listing_id BIGINT UNSIGNED NOT NULL,
  batch_id BIGINT UNSIGNED NULL,
  quantity DECIMAL(12, 2) NOT NULL,
  unit_price DECIMAL(12, 2) NOT NULL,
  line_total DECIMAL(12, 2) NOT NULL,
  CONSTRAINT fk_aoi_order FOREIGN KEY (order_id) REFERENCES agri_orders(order_id) ON DELETE CASCADE,
  CONSTRAINT fk_aoi_listing FOREIGN KEY (listing_id) REFERENCES agri_product_listings(listing_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS agri_seller_reviews (
  review_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  seller_id BIGINT UNSIGNED NOT NULL,
  listing_id BIGINT UNSIGNED NULL,
  farmer_user_id BIGINT UNSIGNED NOT NULL,
  rating TINYINT NOT NULL,
  review_text TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_asr_seller FOREIGN KEY (seller_id) REFERENCES agri_seller_master(seller_id) ON DELETE CASCADE,
  CONSTRAINT fk_asr_user FOREIGN KEY (farmer_user_id) REFERENCES usr_user_mst(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS agri_seller_notifications (
  seller_notif_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  seller_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  title_en VARCHAR(200) NOT NULL,
  title_te VARCHAR(220) NOT NULL,
  body_en TEXT NOT NULL,
  body_te TEXT NOT NULL,
  reference_type VARCHAR(50) NULL,
  reference_id BIGINT UNSIGNED NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_asn_seller FOREIGN KEY (seller_id) REFERENCES agri_seller_master(seller_id) ON DELETE CASCADE,
  CONSTRAINT fk_asn_user FOREIGN KEY (user_id) REFERENCES usr_user_mst(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- Farm Equipment Rental Marketplace Module - MySQL Migration (004)
USE agri_connect;

CREATE TABLE IF NOT EXISTS eq_rental_category (
  category_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category_code VARCHAR(60) NOT NULL UNIQUE,
  name_en VARCHAR(120) NOT NULL,
  name_te VARCHAR(160) NOT NULL,
  description_en VARCHAR(300) NULL,
  description_te VARCHAR(350) NULL,
  image_url VARCHAR(500) NOT NULL,
  display_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_eq_cat_active (is_active, display_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS eq_rental_listing (
  equipment_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  owner_user_id BIGINT UNSIGNED NOT NULL,
  category_id INT UNSIGNED NOT NULL,
  equipment_name VARCHAR(200) NOT NULL,
  brand VARCHAR(120) NOT NULL,
  model VARCHAR(120) NOT NULL,
  manufacturing_year INT NULL,
  capacity_hp VARCHAR(100) NOT NULL,
  condition_status ENUM('EXCELLENT', 'GOOD', 'FAIR', 'NEEDS_REPAIR') NOT NULL DEFAULT 'GOOD',
  registration_number VARCHAR(80) NULL,
  description_text TEXT NOT NULL,

  rate_per_hour DECIMAL(12, 2) NULL,
  rate_per_day DECIMAL(12, 2) NULL,
  rate_per_acre DECIMAL(12, 2) NULL,
  rate_per_operation DECIMAL(12, 2) NULL,
  primary_pricing_unit ENUM('HOUR', 'DAY', 'ACRE', 'OPERATION') NOT NULL DEFAULT 'HOUR',
  min_rental_duration DECIMAL(10, 2) NOT NULL DEFAULT 1,
  min_duration_unit ENUM('HOUR', 'DAY', 'ACRE', 'OPERATION') NOT NULL DEFAULT 'HOUR',
  security_deposit DECIMAL(12, 2) NOT NULL DEFAULT 0,
  operator_charge DECIMAL(12, 2) NOT NULL DEFAULT 0,
  operator_available TINYINT(1) NOT NULL DEFAULT 1,
  transport_charge DECIMAL(12, 2) NOT NULL DEFAULT 0,
  delivery_available TINYINT(1) NOT NULL DEFAULT 1,
  fuel_policy ENUM('INCLUDED', 'EXCLUDED') NOT NULL DEFAULT 'EXCLUDED',
  price_negotiable TINYINT(1) NOT NULL DEFAULT 0,

  state_name VARCHAR(100) NOT NULL DEFAULT 'Andhra Pradesh',
  district_id INT UNSIGNED NOT NULL,
  mandal_id INT UNSIGNED NOT NULL,
  village_id INT UNSIGNED NULL,
  pickup_address VARCHAR(350) NOT NULL,
  latitude DECIMAL(10, 7) NULL,
  longitude DECIMAL(10, 7) NULL,
  service_radius_km INT NOT NULL DEFAULT 25,
  available_from_date DATE NULL,
  available_to_date DATE NULL,
  available_time_slots_json JSON NULL,
  blocked_dates_json JSON NULL,

  listing_status ENUM('DRAFT', 'PENDING_APPROVAL', 'ACTIVE', 'INACTIVE', 'REJECTED', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
  admin_approval_status ENUM('PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED') NOT NULL DEFAULT 'PENDING',
  approval_remarks TEXT NULL,
  approved_by BIGINT UNSIGNED NULL,
  approved_at TIMESTAMP NULL,
  owner_verified TINYINT(1) NOT NULL DEFAULT 0,
  views_count INT NOT NULL DEFAULT 0,
  bookings_count INT NOT NULL DEFAULT 0,
  avg_rating DECIMAL(3, 2) NOT NULL DEFAULT 0,
  reviews_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_eq_owner FOREIGN KEY (owner_user_id) REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_eq_cat FOREIGN KEY (category_id) REFERENCES eq_rental_category(category_id),
  CONSTRAINT fk_eq_dist FOREIGN KEY (district_id) REFERENCES mst_district(district_id),
  CONSTRAINT fk_eq_mandal FOREIGN KEY (mandal_id) REFERENCES mst_mandal(mandal_id),
  CONSTRAINT fk_eq_village FOREIGN KEY (village_id) REFERENCES mst_village(village_id),
  INDEX idx_eq_cat_dist (category_id, district_id, listing_status),
  INDEX idx_eq_owner_status (owner_user_id, listing_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS eq_rental_media (
  media_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  equipment_id BIGINT UNSIGNED NOT NULL,
  media_type ENUM('IMAGE', 'VIDEO', 'OWNERSHIP_PROOF', 'REGISTRATION_DOC', 'INSURANCE_DOC') NOT NULL,
  file_url VARCHAR(500) NOT NULL,
  is_primary TINYINT(1) NOT NULL DEFAULT 0,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_eq_media_listing FOREIGN KEY (equipment_id) REFERENCES eq_rental_listing(equipment_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS eq_rental_booking (
  booking_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_code VARCHAR(40) NOT NULL UNIQUE,
  equipment_id BIGINT UNSIGNED NOT NULL,
  renter_user_id BIGINT UNSIGNED NOT NULL,
  owner_user_id BIGINT UNSIGNED NOT NULL,

  rental_date DATE NOT NULL,
  start_time VARCHAR(10) NOT NULL DEFAULT '08:00',
  end_time VARCHAR(10) NOT NULL DEFAULT '12:00',
  duration_value DECIMAL(10, 2) NOT NULL DEFAULT 1,
  duration_unit ENUM('HOUR', 'DAY', 'ACRE', 'OPERATION') NOT NULL DEFAULT 'HOUR',

  farm_location VARCHAR(350) NOT NULL,
  district_id INT UNSIGNED NULL,
  mandal_id INT UNSIGNED NULL,
  village_id INT UNSIGNED NULL,
  required_service VARCHAR(200) NULL,
  operator_required TINYINT(1) NOT NULL DEFAULT 0,
  transport_required TINYINT(1) NOT NULL DEFAULT 0,
  additional_instructions TEXT NULL,

  unit_rate DECIMAL(12, 2) NOT NULL DEFAULT 0,
  base_rental_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
  operator_charge_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
  transport_charge_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
  other_charges_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
  total_rental_charges DECIMAL(12, 2) NOT NULL DEFAULT 0,
  security_deposit_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
  grand_payable_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,

  booking_status ENUM('REQUESTED', 'ACCEPTED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'REJECTED', 'CANCELLED', 'EXPIRED', 'DISPUTED') NOT NULL DEFAULT 'REQUESTED',
  payment_status ENUM('PENDING', 'PARTIAL', 'PAID', 'REFUNDED') NOT NULL DEFAULT 'PENDING',
  renter_handover_confirmed TINYINT(1) NOT NULL DEFAULT 0,
  renter_return_confirmed TINYINT(1) NOT NULL DEFAULT 0,
  owner_handover_confirmed TINYINT(1) NOT NULL DEFAULT 0,

  owner_remarks TEXT NULL,
  cancellation_reason TEXT NULL,
  cancelled_by_user_id BIGINT UNSIGNED NULL,
  dispute_reason TEXT NULL,
  dispute_resolution_notes TEXT NULL,
  admin_notes TEXT NULL,

  accepted_at TIMESTAMP NULL,
  confirmed_at TIMESTAMP NULL,
  started_at TIMESTAMP NULL,
  completed_at TIMESTAMP NULL,
  cancelled_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_eqb_listing FOREIGN KEY (equipment_id) REFERENCES eq_rental_listing(equipment_id) ON DELETE CASCADE,
  CONSTRAINT fk_eqb_renter FOREIGN KEY (renter_user_id) REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_eqb_owner FOREIGN KEY (owner_user_id) REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  INDEX idx_eqb_equip_date (equipment_id, rental_date, booking_status),
  INDEX idx_eqb_renter (renter_user_id, booking_status),
  INDEX idx_eqb_owner (owner_user_id, booking_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS eq_rental_review (
  review_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_id BIGINT UNSIGNED NOT NULL UNIQUE,
  equipment_id BIGINT UNSIGNED NOT NULL,
  reviewer_user_id BIGINT UNSIGNED NOT NULL,
  owner_user_id BIGINT UNSIGNED NOT NULL,
  rating TINYINT NOT NULL,
  owner_rating TINYINT NOT NULL DEFAULT 5,
  review_text TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_eqr_booking FOREIGN KEY (booking_id) REFERENCES eq_rental_booking(booking_id) ON DELETE CASCADE,
  CONSTRAINT fk_eqr_listing FOREIGN KEY (equipment_id) REFERENCES eq_rental_listing(equipment_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS eq_rental_status_log (
  log_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_id BIGINT UNSIGNED NOT NULL,
  from_status VARCHAR(30) NULL,
  to_status VARCHAR(30) NOT NULL,
  changed_by_user_id BIGINT UNSIGNED NULL,
  remarks TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_eqlog_booking FOREIGN KEY (booking_id) REFERENCES eq_rental_booking(booking_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
