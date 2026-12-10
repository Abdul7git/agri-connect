-- Farm Equipment Rental Marketplace Module - MySQL Migration (004)
USE agriconnect_db;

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
