-- Agricultural Input Seller Module - MySQL Migration (003)
USE agriconnect_db;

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
