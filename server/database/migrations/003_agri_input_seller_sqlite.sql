-- Agricultural Input Seller Module - SQLite Migration (003)
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS agri_seller_master (
  seller_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL UNIQUE REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  business_name TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  mobile_number TEXT NOT NULL,
  email TEXT NULL,
  business_type TEXT NOT NULL DEFAULT 'RETAILER',
  gst_number TEXT NULL,
  district_id INTEGER NOT NULL REFERENCES mst_district(district_id),
  mandal_id INTEGER NOT NULL REFERENCES mst_mandal(mandal_id),
  village_id INTEGER NOT NULL REFERENCES mst_village(village_id),
  shop_address TEXT NOT NULL,
  latitude REAL NULL,
  longitude REAL NULL,
  shop_photo_url TEXT NULL,
  approval_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (approval_status IN ('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'SUSPENDED')),
  approval_remarks TEXT NULL,
  approved_by INTEGER NULL REFERENCES usr_user_mst(user_id),
  approved_at TEXT NULL,
  profile_completed INTEGER NOT NULL DEFAULT 1,
  settings_json TEXT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS agri_seller_licences (
  licence_id INTEGER PRIMARY KEY AUTOINCREMENT,
  seller_id INTEGER NOT NULL REFERENCES agri_seller_master(seller_id) ON DELETE CASCADE,
  licence_type TEXT NOT NULL CHECK (licence_type IN ('SEED', 'FERTILIZER', 'PESTICIDE', 'GENERAL')),
  licence_number TEXT NOT NULL,
  issuing_authority TEXT NULL,
  valid_from TEXT NULL,
  valid_until TEXT NOT NULL,
  document_url TEXT NULL,
  verification_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (verification_status IN ('PENDING', 'VERIFIED', 'REJECTED', 'EXPIRED')),
  reviewer_notes TEXT NULL,
  reviewed_by INTEGER NULL REFERENCES usr_user_mst(user_id),
  reviewed_at TEXT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS agri_product_category (
  category_id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_code TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_te TEXT NOT NULL,
  description_en TEXT NULL,
  description_te TEXT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS agri_product_master (
  master_id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER NOT NULL REFERENCES agri_product_category(category_id),
  product_code TEXT NOT NULL UNIQUE,
  crop_name_en TEXT NULL,
  crop_name_te TEXT NULL,
  name_en TEXT NOT NULL,
  name_te TEXT NOT NULL,
  active_ingredient TEXT NULL,
  formulation TEXT NULL,
  npk_composition TEXT NULL,
  target_crop TEXT NULL,
  registered_uses TEXT NULL,
  is_approved INTEGER NOT NULL DEFAULT 1,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS agri_product_varieties (
  variety_id INTEGER PRIMARY KEY AUTOINCREMENT,
  master_id INTEGER NOT NULL REFERENCES agri_product_master(master_id) ON DELETE CASCADE,
  name_en TEXT NOT NULL,
  name_te TEXT NOT NULL,
  seed_class TEXT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS agri_product_listings (
  listing_id INTEGER PRIMARY KEY AUTOINCREMENT,
  seller_id INTEGER NOT NULL REFERENCES agri_seller_master(seller_id) ON DELETE CASCADE,
  category_id INTEGER NOT NULL REFERENCES agri_product_category(category_id),
  master_id INTEGER NULL REFERENCES agri_product_master(master_id),
  variety_id INTEGER NULL REFERENCES agri_product_varieties(variety_id),
  product_name_en TEXT NOT NULL,
  product_name_te TEXT NULL,
  crop_name TEXT NULL,
  variety_name TEXT NULL,
  brand TEXT NOT NULL,
  manufacturer TEXT NOT NULL,
  seed_class TEXT NULL,
  germination_pct REAL NULL,
  purity_pct REAL NULL,
  npk_composition TEXT NULL,
  product_type TEXT NULL,
  active_ingredient TEXT NULL,
  formulation TEXT NULL,
  target_crop TEXT NULL,
  registered_uses TEXT NULL,
  approved_label_info TEXT NULL,
  equipment_model TEXT NULL,
  warranty_months INTEGER NULL,
  pack_size TEXT NOT NULL,
  additional_packs_json TEXT NULL,
  selling_price REAL NOT NULL,
  available_stock REAL NOT NULL DEFAULT 0 CHECK (available_stock >= 0),
  low_stock_threshold REAL NOT NULL DEFAULT 10,
  description_text TEXT NULL,
  approval_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (approval_status IN ('PENDING', 'APPROVED', 'REJECTED')),
  is_active INTEGER NOT NULL DEFAULT 1,
  approval_remarks TEXT NULL,
  approved_by INTEGER NULL REFERENCES usr_user_mst(user_id),
  approved_at TEXT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS agri_product_batches (
  batch_id INTEGER PRIMARY KEY AUTOINCREMENT,
  listing_id INTEGER NOT NULL REFERENCES agri_product_listings(listing_id) ON DELETE CASCADE,
  seller_id INTEGER NOT NULL REFERENCES agri_seller_master(seller_id) ON DELETE CASCADE,
  batch_number TEXT NOT NULL,
  mfg_date TEXT NULL,
  expiry_date TEXT NULL,
  initial_qty REAL NOT NULL,
  remaining_qty REAL NOT NULL CHECK (remaining_qty >= 0),
  licence_id INTEGER NULL REFERENCES agri_seller_licences(licence_id) ON DELETE SET NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS agri_product_inventory (
  inventory_log_id INTEGER PRIMARY KEY AUTOINCREMENT,
  listing_id INTEGER NOT NULL REFERENCES agri_product_listings(listing_id) ON DELETE CASCADE,
  batch_id INTEGER NULL REFERENCES agri_product_batches(batch_id) ON DELETE SET NULL,
  seller_id INTEGER NOT NULL REFERENCES agri_seller_master(seller_id) ON DELETE CASCADE,
  movement_type TEXT NOT NULL CHECK (movement_type IN ('OPENING', 'ADD_STOCK', 'ADJUSTMENT', 'ORDER_RESERVED', 'EXPIRED_WRITE_OFF')),
  qty_delta REAL NOT NULL,
  balance_after REAL NOT NULL CHECK (balance_after >= 0),
  notes TEXT NULL,
  created_by_user_id INTEGER NOT NULL REFERENCES usr_user_mst(user_id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS agri_product_images (
  image_id INTEGER PRIMARY KEY AUTOINCREMENT,
  listing_id INTEGER NOT NULL REFERENCES agri_product_listings(listing_id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  is_primary INTEGER NOT NULL DEFAULT 0,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS agri_farmer_enquiries (
  enquiry_id INTEGER PRIMARY KEY AUTOINCREMENT,
  farmer_user_id INTEGER NOT NULL REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  farmer_id INTEGER NULL REFERENCES farmer_profile_t(farmer_id) ON DELETE SET NULL,
  seller_id INTEGER NOT NULL REFERENCES agri_seller_master(seller_id) ON DELETE CASCADE,
  listing_id INTEGER NOT NULL REFERENCES agri_product_listings(listing_id) ON DELETE CASCADE,
  required_quantity REAL NOT NULL,
  expected_price REAL NULL,
  message_text TEXT NULL,
  seller_response_price REAL NULL,
  seller_response_note TEXT NULL,
  availability_confirmed INTEGER NULL,
  status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Viewed', 'Responded', 'Negotiating', 'Converted', 'Closed')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS agri_orders (
  order_id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_number TEXT NOT NULL UNIQUE,
  farmer_user_id INTEGER NOT NULL REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  farmer_id INTEGER NULL REFERENCES farmer_profile_t(farmer_id) ON DELETE SET NULL,
  seller_id INTEGER NOT NULL REFERENCES agri_seller_master(seller_id) ON DELETE CASCADE,
  enquiry_id INTEGER NULL REFERENCES agri_farmer_enquiries(enquiry_id) ON DELETE SET NULL,
  total_amount REAL NOT NULL,
  order_status TEXT NOT NULL DEFAULT 'CONFIRMED' CHECK (order_status IN ('CONFIRMED', 'DISPATCHED', 'COMPLETED', 'CANCELLED')),
  payment_mode TEXT NOT NULL DEFAULT 'PAY_AT_SHOP',
  notes TEXT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS agri_order_items (
  order_item_id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES agri_orders(order_id) ON DELETE CASCADE,
  listing_id INTEGER NOT NULL REFERENCES agri_product_listings(listing_id),
  batch_id INTEGER NULL REFERENCES agri_product_batches(batch_id),
  quantity REAL NOT NULL,
  unit_price REAL NOT NULL,
  line_total REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS agri_seller_reviews (
  review_id INTEGER PRIMARY KEY AUTOINCREMENT,
  seller_id INTEGER NOT NULL REFERENCES agri_seller_master(seller_id) ON DELETE CASCADE,
  listing_id INTEGER NULL REFERENCES agri_product_listings(listing_id) ON DELETE SET NULL,
  farmer_user_id INTEGER NOT NULL REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text TEXT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS agri_seller_notifications (
  seller_notif_id INTEGER PRIMARY KEY AUTOINCREMENT,
  seller_id INTEGER NOT NULL REFERENCES agri_seller_master(seller_id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES usr_user_mst(user_id) ON DELETE CASCADE,
  title_en TEXT NOT NULL,
  title_te TEXT NOT NULL,
  body_en TEXT NOT NULL,
  body_te TEXT NOT NULL,
  reference_type TEXT NULL,
  reference_id INTEGER NULL,
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_agri_seller_dist ON agri_seller_master(district_id, approval_status);
CREATE INDEX IF NOT EXISTS idx_agri_listing_store ON agri_product_listings(category_id, approval_status, is_active);
CREATE INDEX IF NOT EXISTS idx_agri_listing_seller ON agri_product_listings(seller_id, approval_status);
CREATE INDEX IF NOT EXISTS idx_agri_enq_seller ON agri_farmer_enquiries(seller_id, status);
CREATE INDEX IF NOT EXISTS idx_agri_enq_farmer ON agri_farmer_enquiries(farmer_user_id, created_at);
