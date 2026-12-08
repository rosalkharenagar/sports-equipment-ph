-- ============================================================================
-- SPORTS EQUIPMENT - Ordering & Management System Database Schema
-- Database: sports_equipment_db
-- Compatible with MySQL 8.x and MariaDB 10.4+ (XAMPP / phpMyAdmin)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS sports_equipment_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE sports_equipment_db;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS activity_logs;
DROP TABLE IF EXISTS suppliers;
DROP TABLE IF EXISTS system_settings;
DROP TABLE IF EXISTS stock_movements;
DROP TABLE IF EXISTS transactions;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS customers;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS roles;

SET FOREIGN_KEY_CHECKS = 1;

-- 1. Roles (admin, manager, staff, customer)
CREATE TABLE roles (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  description VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Users (Admin, Manager, Staff, Customer accounts)
CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  role_id INT UNSIGNED NOT NULL,
  staff_code VARCHAR(30) NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  username VARCHAR(80) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(30) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  last_login_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_se_users_role FOREIGN KEY (role_id) REFERENCES roles(id) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_se_users_role ON users(role_id);

-- 3. Customers
CREATE TABLE customers (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NULL UNIQUE,
  customer_code VARCHAR(30) NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  contact_number VARCHAR(30) NOT NULL,
  delivery_address VARCHAR(255) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_se_customers_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_se_customers_email ON customers(email);

-- 4. Categories
CREATE TABLE categories (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  slug VARCHAR(120) NOT NULL UNIQUE,
  description VARCHAR(255) NULL,
  status ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Products
CREATE TABLE products (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_code VARCHAR(30) NOT NULL UNIQUE,
  category_id INT UNSIGNED NOT NULL,
  name VARCHAR(150) NOT NULL,
  description TEXT NOT NULL,
  image_url VARCHAR(500) NOT NULL,
  unit VARCHAR(40) NOT NULL DEFAULT 'piece',
  price DECIMAL(12,2) NOT NULL,
  quantity_on_hand INT NOT NULL DEFAULT 0,
  reorder_level INT NOT NULL DEFAULT 5,
  batch_number VARCHAR(60) NULL,
  expiration_date DATE NULL,
  status ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_se_products_category FOREIGN KEY (category_id) REFERENCES categories(id) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_se_products_cat ON products(category_id);

-- 6. Orders
CREATE TABLE orders (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_code VARCHAR(30) NOT NULL UNIQUE,
  customer_id INT UNSIGNED NOT NULL,
  fulfillment_type ENUM('Delivery', 'Store Pickup') NOT NULL DEFAULT 'Delivery',
  delivery_address VARCHAR(255) NULL,
  contact_number VARCHAR(30) NOT NULL,
  subtotal DECIMAL(12,2) NOT NULL,
  delivery_fee DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  total_amount DECIMAL(12,2) NOT NULL,
  payment_method ENUM('Cash on Delivery', 'Cash on Pickup', 'GCash', 'Maya', 'Bank Transfer') NOT NULL DEFAULT 'Cash on Delivery',
  payment_status ENUM('Unpaid', 'Paid', 'Partially Paid', 'Refunded') NOT NULL DEFAULT 'Unpaid',
  order_status ENUM('Pending', 'Confirmed', 'Preparing', 'Ready for Pickup', 'Out for Delivery', 'Completed', 'Cancelled') NOT NULL DEFAULT 'Pending',
  notes TEXT NULL,
  stock_deducted TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_se_orders_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_se_orders_customer ON orders(customer_id);
CREATE INDEX idx_se_orders_status ON orders(order_status);

-- 7. Order Items
CREATE TABLE order_items (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id INT UNSIGNED NOT NULL,
  product_id INT UNSIGNED NOT NULL,
  product_name VARCHAR(150) NOT NULL,
  product_code VARCHAR(30) NOT NULL,
  unit VARCHAR(40) NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  unit_price DECIMAL(12,2) NOT NULL,
  subtotal DECIMAL(12,2) NOT NULL,
  CONSTRAINT fk_se_oi_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_se_oi_product FOREIGN KEY (product_id) REFERENCES products(id) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Transactions
CREATE TABLE transactions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  transaction_code VARCHAR(30) NOT NULL UNIQUE,
  order_id INT UNSIGNED NOT NULL,
  customer_id INT UNSIGNED NOT NULL,
  payment_method ENUM('Cash on Delivery', 'Cash on Pickup', 'GCash', 'Maya', 'Bank Transfer', 'Cash') NOT NULL,
  subtotal DECIMAL(12,2) NOT NULL,
  delivery_fee DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  total_amount DECIMAL(12,2) NOT NULL,
  payment_status ENUM('Unpaid', 'Paid', 'Partially Paid', 'Refunded') NOT NULL DEFAULT 'Unpaid',
  recorded_by INT UNSIGNED NULL,
  transaction_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_se_txn_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_se_txn_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON UPDATE CASCADE,
  CONSTRAINT fk_se_txn_user FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Stock Movements
CREATE TABLE stock_movements (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id INT UNSIGNED NOT NULL,
  movement_type ENUM('Stock In', 'Stock Out', 'Order Deduction', 'Order Restock', 'Adjustment') NOT NULL,
  quantity_change INT NOT NULL,
  previous_qty INT NOT NULL,
  new_qty INT NOT NULL,
  reference_code VARCHAR(40) NULL,
  notes VARCHAR(255) NULL,
  performed_by INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_se_sm_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_se_sm_user FOREIGN KEY (performed_by) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. System Settings
CREATE TABLE system_settings (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  setting_key VARCHAR(100) NOT NULL UNIQUE,
  setting_value TEXT NOT NULL,
  setting_group VARCHAR(60) NOT NULL DEFAULT 'general',
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Suppliers (Philippine Sports Suppliers)
CREATE TABLE suppliers (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  supplier_code VARCHAR(30) NOT NULL UNIQUE,
  company_name VARCHAR(150) NOT NULL,
  contact_person VARCHAR(120) NOT NULL,
  contact_number VARCHAR(30) NOT NULL,
  email VARCHAR(160) NULL,
  address VARCHAR(255) NULL,
  supplied_category VARCHAR(120) NULL,
  status ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Activity Logs
CREATE TABLE activity_logs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NULL,
  actor_name VARCHAR(120) NOT NULL,
  actor_role VARCHAR(40) NOT NULL,
  action VARCHAR(100) NOT NULL,
  module VARCHAR(60) NOT NULL,
  details VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_se_al_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- SPORTS EQUIPMENT (Philippines) - 50 Products Seed Data (With Pickleball)
-- Accounts (active in DB, hidden from login UI):
--   Admin:   Admin@gmail.com   / admin123
--   Manager: Manager@gmail.com / manager123
--   Staff:   Staff@gmail.com   / staff123
-- ============================================================================

USE sports_equipment_db;

-- 1. Roles
INSERT INTO roles (id, name, description) VALUES
  (1, 'admin', 'Full system administrator controlling products, categories, customers, orders, transactions, inventory, staff/manager accounts, reports, and settings'),
  (2, 'manager', 'Store manager with unified Staff & Manager dashboard for orders, inventory, products, customers, transactions, and reports'),
  (3, 'staff', 'Store staff with unified Staff & Manager dashboard for processing orders, updating order statuses, recording sales transactions, and monitoring inventory'),
  (4, 'customer', 'Registered customer able to browse sports equipment, add to cart, place orders, and track order history');

-- 2. Users
INSERT INTO users (id, role_id, staff_code, full_name, username, email, password_hash, phone, is_active) VALUES
  (1, 1, 'EMP-001', 'System Administrator', 'Admin@gmail.com', 'Admin@gmail.com', '$2y$10$dy.8P6Rl22wvyZek41yJZ.PL4w42jcbZyCYTJgUAWq5zFzgwe4Kd.', '09171234501', 1),
  (2, 2, 'EMP-002', 'Store Manager', 'Manager@gmail.com', 'Manager@gmail.com', '$2y$10$V8a2cOyHGzjr3hnrTCq.A.t5s3UEeSCjCI54gZAHXxHlkIewVzvdC', '09171234502', 1),
  (3, 3, 'EMP-003', 'Frontline Staff', 'Staff@gmail.com', 'Staff@gmail.com', '$2y$10$qPokXR.q6KaA6JhTTrOmjOIYhQRFYhvUh1PHhQdhpfiy3CULZeYTC', '09171234503', 1),
  (4, 4, NULL, 'Juan Dela Cruz', 'juan@gmail.com', 'juan@gmail.com', '$2y$10$TPHZgeljQ9.DQt/CRpzdWOy/j7Gcf21A6OLtD/nbKxOv1FSHXnzH2', '09175551101', 1),
  (5, 4, NULL, 'Maria Clara Santos', 'maria@gmail.com', 'maria@gmail.com', '$2y$10$TPHZgeljQ9.DQt/CRpzdWOy/j7Gcf21A6OLtD/nbKxOv1FSHXnzH2', '09185552202', 1),
  (6, 4, NULL, 'Carlos Mendoza', 'carlos@gmail.com', 'carlos@gmail.com', '$2y$10$TPHZgeljQ9.DQt/CRpzdWOy/j7Gcf21A6OLtD/nbKxOv1FSHXnzH2', '09195553303', 1),
  (7, 4, NULL, 'Anne Reyes', 'anne@gmail.com', 'anne@gmail.com', '$2y$10$TPHZgeljQ9.DQt/CRpzdWOy/j7Gcf21A6OLtD/nbKxOv1FSHXnzH2', '09205554404', 1);

-- 3. Customers
INSERT INTO customers (id, user_id, customer_code, full_name, email, contact_number, delivery_address, is_active) VALUES
  (1, 4, 'CUST-001', 'Juan Dela Cruz', 'juan@gmail.com', '09175551101', '128 Espana Blvd, Sampaloc, Manila', 1),
  (2, 5, 'CUST-002', 'Maria Clara Santos', 'maria@gmail.com', '09185552202', '45 Katipunan Ave, Quezon City', 1),
  (3, 6, 'CUST-003', 'Carlos Mendoza', 'carlos@gmail.com', '09195553303', '210 Lacson St, Bacolod City, Negros Occidental', 1),
  (4, 7, 'CUST-004', 'Anne Reyes', 'anne@gmail.com', '09205554404', '88 Gorordo Ave, Cebu City', 1);

-- 4. Categories (5 Sports Categories, 10 products each = 50 products)
INSERT INTO categories (id, name, slug, description, status) VALUES
  (1, 'Pickleball & Racket Sports', 'pickleball-racket-sports', 'Tournament Pickleball paddles, outdoor balls, portable nets, badminton, tennis, and table tennis gear.', 'Active'),
  (2, 'Basketball & Court Sports', 'basketball-court-sports', 'Liga basketballs, Palaro indoor/beach volleyballs, rims, knee pads, and court essentials.', 'Active'),
  (3, 'Field, Pitch & Golf Sports', 'field-pitch-golf-sports', 'Soccer balls, goalkeeper gear, baseball mitts & bats, American footballs, and golf equipment.', 'Active'),
  (4, 'Philippine Traditional & Combat', 'philippine-traditional-combat', 'Rattan Arnis sticks, Sepak Takraw balls & nets, Pinoy Pride boxing gloves, and martial arts gear.', 'Active'),
  (5, 'Fitness, Gym & Athletics', 'fitness-gym-athletics', 'Hex dumbbells, kettlebells, barbells, yoga mats, resistance bands, agility kits, and sports bottles.', 'Active');

-- 5. Products (50 Complete Sports Equipment Products)
INSERT INTO products (
  id, product_code, category_id, name, description, image_url,
  unit, price, quantity_on_hand, reorder_level, batch_number, expiration_date, status
) VALUES
  -- Category 1: Pickleball & Racket Sports (10)
  (1,  'PK-001', 1, 'Pro Carbon Fiber Pickleball Paddle', 'Raw T700 carbon fiber face with 16mm polypropylene honeycomb core for explosive spin and control on Philippine pickleball courts.', 'images/products/pickleball-paddle.jpg', 'piece', 2450.00, 22, 6, 'BATCH-PK26-01', NULL, 'Active'),
  (2,  'PK-002', 1, 'Fiberglass Pickleball Paddle Duo Set', 'Two lightweight fiberglass pickleball paddles with cushioned grip and 2 outdoor balls—perfect for doubles play.', 'images/products/pickleball-duo.jpg', 'set', 3200.00, 15, 5, 'BATCH-PK26-02', NULL, 'Active'),
  (3,  'PK-003', 1, 'Tournament Outdoor Pickleball Balls (6-Pack)', '40-hole precision-drilled rotational-molded outdoor pickleballs in high-visibility neon colors.', 'images/products/pickleball-balls.jpg', 'pack', 650.00, 35, 10, 'BATCH-PK26-03', NULL, 'Active'),
  (4,  'PK-004', 1, 'Portable Regulation Pickleball Net System', 'Official 22ft regulation width powder-coated steel frame pickleball net with quick setup and carry bag.', 'images/products/pickleball-net.jpg', 'set', 5900.00, 4, 5, 'BATCH-PK26-04', NULL, 'Active'),
  (5,  'PK-005', 1, 'Perforated Pickleball Overgrip Tape (4-Pack)', 'Sweat-absorbent non-slip overgrip tape rolls designed for humid tropical court matches.', 'images/products/pickleball-grip.jpg', 'pack', 320.00, 40, 10, 'BATCH-PK26-05', NULL, 'Active'),
  (6,  'PK-006', 1, 'Carbon Smash Badminton Racket Set', 'Lightweight carbon-graphite twin racket set with shuttlecocks and padded zip cover.', 'images/products/badminton.jpg', 'set', 1650.00, 18, 6, 'BATCH-PK26-06', NULL, 'Active'),
  (7,  'PK-007', 1, 'Feather Tournament Shuttlecocks (12-Tube)', 'Grade-A goose feather shuttlecocks with durable natural cork head for crisp flight consistency.', 'images/products/shuttlecocks.jpg', 'tube', 890.00, 26, 8, 'BATCH-PK26-07', NULL, 'Active'),
  (8,  'PK-008', 1, 'Pro Graphite Tennis Racket', 'Pre-strung 100 sq in midplus graphite tennis racket offering balanced power and baseline control.', 'images/products/tennis-racket.jpg', 'piece', 3400.00, 12, 4, 'BATCH-PK26-08', NULL, 'Active'),
  (9,  'PK-009', 1, 'Championship Pressurized Tennis Balls (3-Can)', 'Heavy-duty felt championship tennis balls suitable for hardcourt and clay surfaces.', 'images/products/tennis-balls.jpg', 'can', 420.00, 32, 10, 'BATCH-PK26-09', NULL, 'Active'),
  (10, 'PK-010', 1, 'Table Tennis Pro Paddle & 3-Ball Set', 'Twin 5-ply wood paddles with high-spin rubber faces plus three 3-star ABS ping pong balls.', 'images/products/table-tennis.jpg', 'set', 790.00, 24, 6, 'BATCH-PK26-10', NULL, 'Active'),

  -- Category 2: Basketball & Court Sports (10)
  (11, 'BC-001', 2, 'Liga Pro Leather Basketball (Size 7)', 'Official Size 7 composite leather basketball with deep channel grip for Philippine indoor and barangay courts.', 'images/products/basketball.jpg', 'piece', 1250.00, 28, 8, 'BATCH-BC26-01', NULL, 'Active'),
  (12, 'BC-002', 2, 'Streetball Outdoor Rubber Basketball', 'Abrasion-resistant vulcanized rubber basketball built for rough concrete half-courts.', 'images/products/basketball.jpg', 'piece', 780.00, 34, 8, 'BATCH-BC26-02', NULL, 'Active'),
  (13, 'BC-003', 2, 'Heavy-Duty Basketball Rim & Weather Net', '18-inch solid steel breakaway basketball rim with all-weather nylon net and mounting bolts.', 'images/products/basketball-rim.jpg', 'set', 1850.00, 10, 4, 'BATCH-BC26-03', NULL, 'Active'),
  (14, 'BC-004', 2, 'Palaro Indoor Competition Volleyball', 'Soft-touch microfiber competition volleyball engineered for collegiate and Palarong Pambansa matches.', 'images/products/volleyball.jpg', 'piece', 1100.00, 22, 6, 'BATCH-BC26-04', NULL, 'Active'),
  (15, 'BC-005', 2, 'Beach & Outdoor Waterproof Volleyball', 'Machine-stitched waterproof synthetic leather volleyball built for sand and outdoor courts.', 'images/products/volleyball.jpg', 'piece', 950.00, 19, 6, 'BATCH-BC26-05', NULL, 'Active'),
  (16, 'BC-006', 2, 'Competition Volleyball Net with Steel Cable', 'Official 32ft polyethylene volleyball net with reinforced top tape and steel tension cable.', 'images/products/takraw-net.jpg', 'piece', 2200.00, 9, 4, 'BATCH-BC26-06', NULL, 'Active'),
  (17, 'BC-007', 2, 'Padded Volleyball Knee Pads Pair', 'High-density EVA foam knee guards with breathable compression sleeve for court dives.', 'images/products/knee-pads.jpg', 'pair', 540.00, 25, 8, 'BATCH-BC26-07', NULL, 'Active'),
  (18, 'BC-008', 2, 'Dual-Action Ball Air Pump & Needle Kit', 'Fast push-pull air pump with 3 stainless inflation needles and flexible hose.', 'images/products/ball-pump.jpg', 'set', 280.00, 45, 12, 'BATCH-BC26-08', NULL, 'Active'),
  (19, 'BC-009', 2, 'Barangay Liga Mesh Scrimmage Jersey Vest', 'Breathable quick-dry athletic training jersey vest in vibrant team red.', 'images/products/jersey-vest.jpg', 'piece', 680.00, 30, 8, 'BATCH-BC26-09', NULL, 'Active'),
  (20, 'BC-010', 2, 'Pro Court Referee Whistle & Lanyard', 'Pealess high-decibel 115dB referee whistle with breakaway lanyard for indoor/outdoor games.', 'images/products/whistle.jpg', 'piece', 250.00, 38, 10, 'BATCH-BC26-10', NULL, 'Active'),

  -- Category 3: Field, Pitch & Golf Sports (10)
  (21, 'FP-001', 3, 'Match Grade Stitched Soccer Ball (Size 5)', 'Classic black-and-white thermally bonded Size 5 match soccer ball for turf and grass.', 'images/products/soccer-ball.jpg', 'piece', 1450.00, 20, 6, 'BATCH-FP26-01', NULL, 'Active'),
  (22, 'FP-002', 3, 'Pro Impact Shin Guards with Sleeves', 'Lightweight curved polypropylene shell shin guards with breathable compression sleeves.', 'images/products/shin-guards.jpg', 'pair', 490.00, 26, 8, 'BATCH-FP26-02', NULL, 'Active'),
  (23, 'FP-003', 3, 'Goalkeeper Grip Latex Gloves', '4mm super-soft German latex palm goalkeeper gloves with wrist lockdown strap.', 'images/products/goalkeeper-gloves.jpg', 'pair', 1150.00, 14, 5, 'BATCH-FP26-03', NULL, 'Active'),
  (24, 'FP-004', 3, 'Classic Leather Baseball Mitt & Glove', '12.5-inch full-grain cowhide outfield/infield baseball mitt with deep pocket.', 'images/products/baseball-mitt.jpg', 'piece', 2100.00, 12, 4, 'BATCH-FP26-04', NULL, 'Active'),
  (25, 'FP-005', 3, 'Hardwood Maple Baseball Bat (32-inch)', 'Pro-balanced solid maple wood baseball bat with tacky grip tape.', 'images/products/baseball-bat.jpg', 'piece', 1890.00, 11, 4, 'BATCH-FP26-05', NULL, 'Active'),
  (26, 'FP-006', 3, 'Official Stitched Hardcore Baseball (2-Pack)', 'Raised-seam full leather cover regulation baseballs for batting practice and games.', 'images/products/baseball-ball.jpg', 'pack', 460.00, 29, 8, 'BATCH-FP26-06', NULL, 'Active'),
  (27, 'FP-007', 3, 'Composite Leather American Football', 'Official size pebble-grain composite football with double-laced grip.', 'images/products/football.jpg', 'piece', 1350.00, 15, 5, 'BATCH-FP26-07', NULL, 'Active'),
  (28, 'FP-008', 3, 'Precision Blade Golf Putter', 'Milled face stainless steel blade putter with high-contrast alignment line.', 'images/products/golf-putter.jpg', 'piece', 3850.00, 8, 3, 'BATCH-FP26-08', NULL, 'Active'),
  (29, 'FP-009', 3, 'Tour Distance Golf Balls (12-Pack)', 'Low-compression 2-piece distance golf balls engineered for straight flight and soft feel.', 'images/products/golf-balls.jpg', 'box', 1180.00, 18, 5, 'BATCH-FP26-09', NULL, 'Active'),
  (30, 'FP-010', 3, 'Pop-Up Soccer Training Goal Net (Pair)', 'Portable 4ft foldable fiberglass-frame soccer training goals with ground pegs.', 'images/products/soccer-goal.jpg', 'pair', 2450.00, 7, 3, 'BATCH-FP26-10', NULL, 'Active'),

  -- Category 4: Philippine Traditional & Combat Sports (10)
  (31, 'TC-001', 4, 'Rattan Arnis Sticks Pair (With Sleeve)', 'Authentic 28-inch Philippine rattan Arnis / Kali / Eskrima sticks with red grip wrap and carrying sleeve.', 'images/products/arnis.jpg', 'pair', 450.00, 35, 10, 'BATCH-TC26-01', NULL, 'Active'),
  (32, 'TC-002', 4, 'Padded Foam Practice Arnis Sticks Pair', 'High-density foam-padded Arnis sparring sticks ideal for school PE and beginners.', 'images/products/arnis.jpg', 'pair', 580.00, 28, 8, 'BATCH-TC26-02', NULL, 'Active'),
  (33, 'TC-003', 4, 'Arnis Full-Face Protective Headgear', 'Steel-bar face cage Arnis tournament headgear with shock-absorbing inner padding.', 'images/products/arnis-headgear.jpg', 'piece', 1650.00, 11, 4, 'BATCH-TC26-03', NULL, 'Active'),
  (34, 'TC-004', 4, 'Sepak Takraw Woven Competition Ball', 'Official tournament-grade woven synthetic rattan Sepak Takraw ball with high bounce resilience.', 'images/products/sepak-takraw.jpg', 'piece', 380.00, 24, 8, 'BATCH-TC26-04', NULL, 'Active'),
  (35, 'TC-005', 4, 'Sepak Takraw Official Court Net', 'Regulation 6.1m nylon Sepak Takraw net with red-trimmed top binding.', 'images/products/takraw-net.jpg', 'piece', 1250.00, 9, 4, 'BATCH-TC26-05', NULL, 'Active'),
  (36, 'TC-006', 4, 'Pinoy Pride Pro Boxing Gloves (12oz Red)', 'Multi-layer shock-absorbing leather boxing gloves with wide Velcro wrist support.', 'images/products/boxing-gloves.jpg', 'pair', 1850.00, 5, 6, 'BATCH-TC26-06', NULL, 'Active'),
  (37, 'TC-007', 4, 'Cotton Boxing Hand Wraps (4.5m Pair)', 'Semi-elastic breathable cotton hand wraps with thumb loop for knuckle & wrist protection.', 'images/products/hand-wraps.jpg', 'pair', 260.00, 42, 10, 'BATCH-TC26-07', NULL, 'Active'),
  (38, 'TC-008', 4, 'Curved Focus Punch Mitts Trainer Pair', 'Contoured coach focus mitts with high-impact gel palm absorption.', 'images/products/punch-mitts.jpg', 'pair', 1120.00, 16, 5, 'BATCH-TC26-08', NULL, 'Active'),
  (39, 'TC-009', 4, 'Heavy Hanging Punching Bag (4ft)', 'Reinforced PU leather heavy training bag with steel hanging chains and swivel.', 'images/products/punching-bag.jpg', 'piece', 2650.00, 6, 3, 'BATCH-TC26-09', NULL, 'Active'),
  (40, 'TC-010', 4, 'Taekwondo / Combat Body Chest Guard', 'Reversible red/blue shock-absorbing sparring chest protector with secure tie straps.', 'images/products/chest-guard.jpg', 'piece', 1380.00, 13, 4, 'BATCH-TC26-10', NULL, 'Active'),

  -- Category 5: Fitness, Gym & Athletics (10)
  (41, 'FG-001', 5, 'Hex Rubber Dumbbell Set (10kg Pair)', 'Anti-roll hexagonal rubber-coated dumbbells with knurled chrome handles.', 'images/products/dumbbells.jpg', 'pair', 2400.00, 16, 5, 'BATCH-FG26-01', NULL, 'Active'),
  (42, 'FG-002', 5, 'Cast Iron Competition Kettlebell (12kg)', 'Powder-coated solid cast iron kettlebell with wide smooth grip handle.', 'images/products/kettlebell.jpg', 'piece', 1650.00, 14, 5, 'BATCH-FG26-02', NULL, 'Active'),
  (43, 'FG-003', 5, 'Adjustable Weightlifting Barbell Set (20kg)', 'Chrome steel bar with detachable rubber-coated weight plates and spinlock collars.', 'images/products/barbell.jpg', 'set', 3150.00, 9, 4, 'BATCH-FG26-03', NULL, 'Active'),
  (44, 'FG-004', 5, 'Non-Slip Pro TPE Yoga & Exercise Mat', '8mm extra-thick dual-layer cushioned yoga & stretching mat with carry strap.', 'images/products/yoga-mat.jpg', 'piece', 850.00, 27, 8, 'BATCH-FG26-04', NULL, 'Active'),
  (45, 'FG-005', 5, 'Resistance Bands 5-Piece Power Kit', 'Progressive resistance loop bands (X-Light to XX-Heavy) for mobility and strength training.', 'images/products/resistance-bands.jpg', 'set', 650.00, 31, 8, 'BATCH-FG26-05', NULL, 'Active'),
  (46, 'FG-006', 5, 'Agility Speed Jump Rope & Cones Kit', 'Tangle-free ball-bearing speed jump rope paired with sports agility disc cones.', 'images/products/agility-kit.jpg', 'set', 480.00, 4, 6, 'BATCH-FG26-06', NULL, 'Active'),
  (47, 'FG-007', 5, 'Ab Wheel Roller & Knee Pad Set', 'Dual-wheel non-slip core trainer with thick EVA foam knee mat.', 'images/products/ab-roller.jpg', 'set', 520.00, 21, 6, 'BATCH-FG26-07', NULL, 'Active'),
  (48, 'FG-008', 5, 'Ergonomic Push-Up Bar Stand Pair', 'Heavy-duty angled steel push-up bars with cushioned foam handles to protect wrists.', 'images/products/pushup-bars.jpg', 'pair', 490.00, 19, 6, 'BATCH-FG26-08', NULL, 'Active'),
  (49, 'FG-009', 5, 'High-Density Foam Muscle Recovery Roller', '33cm textured EVA trigger-point foam roller for post-workout muscle recovery.', 'images/products/foam-roller.jpg', 'piece', 690.00, 17, 5, 'BATCH-FG26-09', NULL, 'Active'),
  (50, 'FG-010', 5, 'Insulated Sports Stainless Jug (1.5L)', 'Double-wall vacuum insulated athletic water jug keeping hydration ice-cold for 24 hours.', 'images/products/water-jug.jpg', 'piece', 750.00, 29, 8, 'BATCH-FG26-10', NULL, 'Active');

-- 6. Sample Orders
INSERT INTO orders (
  id, order_code, customer_id, fulfillment_type, delivery_address, contact_number,
  subtotal, delivery_fee, total_amount, payment_method, payment_status, order_status,
  notes, stock_deducted, created_at
) VALUES
  (1, 'SE-2026-0001', 1, 'Delivery', '128 Espana Blvd, Sampaloc, Manila', '09175551101', 4900.00, 100.00, 5000.00, 'GCash', 'Paid', 'Completed', 'Pickleball club paddles for weekend open play.', 1, DATE_SUB(NOW(), INTERVAL 5 DAY)),
  (2, 'SE-2026-0002', 2, 'Store Pickup', 'Store Pickup - Quezon City Branch', '09185552202', 2750.00, 0.00, 2750.00, 'Maya', 'Paid', 'Completed', 'School PE varsity order.', 1, DATE_SUB(NOW(), INTERVAL 3 DAY)),
  (3, 'SE-2026-0003', 3, 'Delivery', '210 Lacson St, Bacolod City, Negros Occidental', '09195553303', 2230.00, 120.00, 2350.00, 'Cash on Delivery', 'Paid', 'Out for Delivery', 'Call upon arrival at gate.', 1, DATE_SUB(NOW(), INTERVAL 2 DAY)),
  (4, 'SE-2026-0004', 4, 'Delivery', '88 Gorordo Ave, Cebu City', '09205554404', 3850.00, 120.00, 3970.00, 'Bank Transfer', 'Paid', 'Confirmed', 'Golf putter gift.', 1, DATE_SUB(NOW(), INTERVAL 1 DAY)),
  (5, 'SE-2026-0005', 1, 'Store Pickup', 'Store Pickup - Manila Main Branch', '09175551101', 1100.00, 0.00, 1100.00, 'Cash on Pickup', 'Unpaid', 'Preparing', 'Will pick up at 4 PM.', 1, DATE_SUB(NOW(), INTERVAL 6 HOUR)),
  (6, 'SE-2026-0006', 2, 'Delivery', '45 Katipunan Ave, Quezon City', '09185552202', 3100.00, 100.00, 3200.00, 'GCash', 'Unpaid', 'Pending', 'Pickleball paddle + balls pack.', 1, NOW());

-- 7. Order Items
INSERT INTO order_items (order_id, product_id, product_name, product_code, unit, quantity, unit_price, subtotal) VALUES
  (1, 1, 'Pro Carbon Fiber Pickleball Paddle', 'PK-001', 'piece', 2, 2450.00, 4900.00),
  (2, 14, 'Palaro Indoor Competition Volleyball', 'BC-004', 'piece', 1, 1100.00, 1100.00),
  (2, 6, 'Carbon Smash Badminton Racket Set', 'PK-006', 'set', 1, 1650.00, 1650.00),
  (3, 36, 'Pinoy Pride Pro Boxing Gloves (12oz Red)', 'TC-006', 'pair', 1, 1850.00, 1850.00),
  (3, 34, 'Sepak Takraw Woven Competition Ball', 'TC-004', 'piece', 1, 380.00, 380.00),
  (4, 28, 'Precision Blade Golf Putter', 'FP-008', 'piece', 1, 3850.00, 3850.00),
  (5, 14, 'Palaro Indoor Competition Volleyball', 'BC-004', 'piece', 1, 1100.00, 1100.00),
  (6, 1, 'Pro Carbon Fiber Pickleball Paddle', 'PK-001', 'piece', 1, 2450.00, 2450.00),
  (6, 3, 'Tournament Outdoor Pickleball Balls (6-Pack)', 'PK-003', 'pack', 1, 650.00, 650.00);

-- 8. Transactions
INSERT INTO transactions (transaction_code, order_id, customer_id, payment_method, subtotal, delivery_fee, total_amount, payment_status, recorded_by, transaction_date) VALUES
  ('TXN-2026-0001', 1, 1, 'GCash', 4900.00, 100.00, 5000.00, 'Paid', 3, DATE_SUB(NOW(), INTERVAL 5 DAY)),
  ('TXN-2026-0002', 2, 2, 'Maya', 2750.00, 0.00, 2750.00, 'Paid', 2, DATE_SUB(NOW(), INTERVAL 3 DAY)),
  ('TXN-2026-0003', 3, 3, 'Cash on Delivery', 2230.00, 120.00, 2350.00, 'Paid', 3, DATE_SUB(NOW(), INTERVAL 2 DAY)),
  ('TXN-2026-0004', 4, 4, 'Bank Transfer', 3850.00, 120.00, 3970.00, 'Paid', 1, DATE_SUB(NOW(), INTERVAL 1 DAY)),
  ('TXN-2026-0005', 5, 1, 'Cash on Pickup', 1100.00, 0.00, 1100.00, 'Unpaid', 3, DATE_SUB(NOW(), INTERVAL 6 HOUR)),
  ('TXN-2026-0006', 6, 2, 'GCash', 3100.00, 100.00, 3200.00, 'Unpaid', NULL, NOW());

-- 9. Stock Movements
INSERT INTO stock_movements (product_id, movement_type, quantity_change, previous_qty, new_qty, reference_code, notes, performed_by, created_at) VALUES
  (1, 'Stock In', 25, 0, 25, 'BATCH-PK26-01', 'Initial Pickleball paddle stock', 1, DATE_SUB(NOW(), INTERVAL 7 DAY)),
  (1, 'Order Deduction', -2, 25, 23, 'SE-2026-0001', 'Order placed by Juan Dela Cruz', 3, DATE_SUB(NOW(), INTERVAL 5 DAY)),
  (1, 'Order Deduction', -1, 23, 22, 'SE-2026-0006', 'Order placed by Maria Clara Santos', 3, NOW()),
  (36, 'Stock In', 6, 0, 6, 'BATCH-TC26-06', 'Initial boxing gear stock', 1, DATE_SUB(NOW(), INTERVAL 7 DAY)),
  (36, 'Order Deduction', -1, 6, 5, 'SE-2026-0003', 'Order placed by Carlos Mendoza', 3, DATE_SUB(NOW(), INTERVAL 2 DAY)),
  (46, 'Stock In', 10, 0, 10, 'BATCH-FG26-06', 'Initial training kit stock', 1, DATE_SUB(NOW(), INTERVAL 7 DAY)),
  (46, 'Stock Out', -6, 10, 4, 'OUT-LIGA-01', 'Barangay sports clinic sponsorship', 2, DATE_SUB(NOW(), INTERVAL 1 DAY));

-- 10. System Settings
INSERT INTO system_settings (setting_key, setting_value, setting_group) VALUES
  ('business_name', 'SPORTS EQUIPMENT', 'business'),
  ('business_tagline', 'Built for Champions · Philippine & Global Sports Gear', 'business'),
  ('business_description', 'Complete Philippine sports equipment store featuring Pickleball, Basketball, Volleyball, Soccer, Baseball, Golf, Arnis, Sepak Takraw, Boxing, and Gym Fitness gear.', 'business'),
  ('business_phone', '0917-123-4500', 'business'),
  ('business_email', 'support@sportsequipment.ph', 'business'),
  ('business_address', 'Unit 204 Sports Plaza, Espana Blvd, Manila, Philippines', 'business'),
  ('currency_symbol', '₱', 'business'),
  ('default_delivery_fee', '100', 'order'),
  ('payment_methods', 'Cash on Delivery,Cash on Pickup,GCash,Maya,Bank Transfer', 'order'),
  ('fulfillment_options', 'Delivery,Store Pickup', 'order'),
  ('default_reorder_level', '5', 'inventory'),
  ('low_stock_notifications', 'true', 'inventory'),
  ('expiration_alerts', 'true', 'inventory');


-- 11. Suppliers
INSERT INTO suppliers (supplier_code, company_name, contact_person, contact_number, email, address, supplied_category, status) VALUES
  ('SUP-001', 'Manila Court & Pickleball Distributors', 'Ramon Villanueva', '09178812201', 'orders@manilapickleball.ph', 'Quiapo Sports Arcade, Manila', 'Pickleball & Racket Sports', 'Active'),
  ('SUP-002', 'Pinoy Liga Athletic Manufacturing', 'Teresa Bautista', '09188812202', 'sales@pinoyliga.ph', 'Marikina Shoe & Sports Complex, Metro Manila', 'Basketball & Court Sports', 'Active'),
  ('SUP-003', 'Pampanga Rattan & Combat Craft Co.', 'Eduardo Pascual', '09198812203', 'supply@pampangaarnis.ph', 'Angeles City, Pampanga', 'Philippine Traditional & Combat', 'Active'),
  ('SUP-004', 'Cebu Field & Pitch Sports Trading', 'Clarissa Lim', '09208812204', 'cebu@fieldpitch.ph', 'Mandaue Commercial Strip, Cebu', 'Field, Pitch & Golf Sports', 'Active'),
  ('SUP-005', 'StrongHold Gym & Conditioning PH', 'Jericho Navarro', '09218812205', 'hello@strongholdgym.ph', 'Ortigas Industrial Hub, Pasig', 'Fitness, Gym & Athletics', 'Active');

-- 12. Activity Logs
INSERT INTO activity_logs (user_id, actor_name, actor_role, action, module, details, created_at) VALUES
  (1, 'System Administrator', 'admin', 'System Seeded', 'System', 'Initialized 50 sports equipment products across 5 categories including Pickleball.', DATE_SUB(NOW(), INTERVAL 2 DAY)),
  (2, 'Store Manager', 'manager', 'Stock Out', 'Inventory', 'Deducted 6 sets of PH agility kits for Barangay sports clinic.', DATE_SUB(NOW(), INTERVAL 1 DAY)),
  (3, 'Frontline Staff', 'staff', 'Order Processed', 'Orders', 'Updated order SE-2026-0003 status to Out for Delivery.', DATE_SUB(NOW(), INTERVAL 12 HOUR)),
  (1, 'System Administrator', 'admin', 'Payment Verified', 'Transactions', 'Confirmed Bank Transfer payment for order SE-2026-0004.', DATE_SUB(NOW(), INTERVAL 6 HOUR));


