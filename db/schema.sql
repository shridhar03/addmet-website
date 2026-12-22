-- =====================================================================
-- ADD MET website database (MySQL 8 / MariaDB 10.6+, Hostinger).
-- Safe to run again: every statement is idempotent.
-- JSON is stored in LONGTEXT with a JSON_VALID check, which works on both
-- MySQL and MariaDB.
-- =====================================================================

-- ---------- admin accounts, 2FA devices and sessions ----------
CREATE TABLE IF NOT EXISTS admin_users (
  id CHAR(36) NOT NULL PRIMARY KEY,
  email VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  failed_attempts INT NOT NULL DEFAULT 0,
  locked_until DATETIME NULL,
  last_login_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY admin_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- One row per authenticator app (phone). The TOTP secret is encrypted with APP_SECRET.
CREATE TABLE IF NOT EXISTS admin_mfa_factors (
  id CHAR(36) NOT NULL PRIMARY KEY,
  admin_id CHAR(36) NOT NULL,
  name VARCHAR(60) NOT NULL,
  secret_enc VARCHAR(255) NOT NULL,
  verified TINYINT(1) NOT NULL DEFAULT 0,
  last_used_step BIGINT NOT NULL DEFAULT 0,  -- blocks reusing the same 6-digit code
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY admin_mfa_admin (admin_id),
  CONSTRAINT admin_mfa_admin_fk FOREIGN KEY (admin_id) REFERENCES admin_users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Wrong 6-digit codes per admin (all sign-ins together), so codes can't be guessed by signing in again and again.
CREATE TABLE IF NOT EXISTS admin_mfa_limits (
  admin_id CHAR(36) NOT NULL PRIMARY KEY,
  failures INT NOT NULL DEFAULT 0,
  locked_until DATETIME NULL,
  CONSTRAINT admin_mfa_limits_admin_fk FOREIGN KEY (admin_id) REFERENCES admin_users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- id = SHA-256 of the cookie token, so a database leak doesn't hand out live sessions.
-- aal 1 = password checked, waiting for the 6-digit code; aal 2 = fully signed in.
CREATE TABLE IF NOT EXISTS admin_sessions (
  id CHAR(64) NOT NULL PRIMARY KEY,
  admin_id CHAR(36) NOT NULL,
  aal TINYINT NOT NULL DEFAULT 1,
  pending_factor_id CHAR(36) NULL,
  mfa_failures INT NOT NULL DEFAULT 0,
  ip_hash CHAR(32) NULL,
  user_agent VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME NOT NULL,
  KEY admin_sessions_admin (admin_id),
  KEY admin_sessions_expires (expires_at),
  CONSTRAINT admin_sessions_admin_fk FOREIGN KEY (admin_id) REFERENCES admin_users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Failed sign-in attempts per IP, for rate limiting.
CREATE TABLE IF NOT EXISTS login_attempts (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  ip_hash CHAR(32) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY login_attempts_ip (ip_hash, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- website content ----------
CREATE TABLE IF NOT EXISTS services (
  id CHAR(36) NOT NULL PRIMARY KEY,
  slug VARCHAR(120) NOT NULL,
  name VARCHAR(200) NOT NULL,
  short TEXT NULL,
  overview LONGTEXT NOT NULL CHECK (JSON_VALID(overview)),
  properties LONGTEXT NOT NULL CHECK (JSON_VALID(properties)),
  benefits LONGTEXT NOT NULL CHECK (JSON_VALID(benefits)),
  applications LONGTEXT NOT NULL CHECK (JSON_VALID(applications)),
  specs LONGTEXT NOT NULL CHECK (JSON_VALID(specs)),
  industry_slugs LONGTEXT NOT NULL CHECK (JSON_VALID(industry_slugs)),
  images LONGTEXT NOT NULL CHECK (JSON_VALID(images)),
  category_slug VARCHAR(60) NULL,
  before_after LONGTEXT NULL CHECK (before_after IS NULL OR JSON_VALID(before_after)),
  status ENUM('draft','published','archived') NOT NULL DEFAULT 'draft',
  is_verified TINYINT(1) NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY services_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS industries (
  id CHAR(36) NOT NULL PRIMARY KEY,
  slug VARCHAR(120) NOT NULL,
  name VARCHAR(200) NOT NULL,
  description TEXT NULL,
  status ENUM('draft','published','archived') NOT NULL DEFAULT 'published',
  sort_order INT NOT NULL DEFAULT 0,
  UNIQUE KEY industries_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS certifications (
  id CHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  issuer VARCHAR(200) NULL,
  certificate_number VARCHAR(120) NULL,
  valid_until DATE NULL,
  image_path VARCHAR(300) NULL,
  file_path VARCHAR(300) NULL,
  status ENUM('draft','published','archived') NOT NULL DEFAULT 'draft',
  sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS documents (
  id CHAR(36) NOT NULL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  category ENUM('datasheet','brochure','certificate','guide','other') NOT NULL DEFAULT 'other',
  description TEXT NULL,
  file_path VARCHAR(300) NOT NULL,
  status ENUM('draft','published','archived') NOT NULL DEFAULT 'draft',
  sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS gallery_images (
  id CHAR(36) NOT NULL PRIMARY KEY,
  storage_path VARCHAR(300) NOT NULL,
  alt VARCHAR(300) NOT NULL,
  caption VARCHAR(300) NULL,
  status ENUM('draft','published','archived') NOT NULL DEFAULT 'published',
  sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS website_content (
  `key` VARCHAR(120) NOT NULL PRIMARY KEY,
  title VARCHAR(300) NULL,
  body TEXT NULL,
  data LONGTEXT NOT NULL CHECK (JSON_VALID(data)),
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS website_settings (
  `key` VARCHAR(120) NOT NULL PRIMARY KEY,
  value LONGTEXT NOT NULL CHECK (JSON_VALID(value)),
  is_public TINYINT(1) NOT NULL DEFAULT 0,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- enquiries ----------
CREATE TABLE IF NOT EXISTS enquiries (
  id CHAR(36) NOT NULL PRIMARY KEY,
  reference VARCHAR(20) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  company_name VARCHAR(160) NULL,
  email VARCHAR(254) NOT NULL,
  phone VARCHAR(30) NULL,
  interest VARCHAR(200) NULL,
  enquiry_type VARCHAR(20) NOT NULL DEFAULT 'general',
  message TEXT NOT NULL,
  quantity VARCHAR(120) NULL,
  requirements LONGTEXT NOT NULL CHECK (JSON_VALID(requirements)),
  attachment_path VARCHAR(300) NULL,
  status ENUM('new','contacted','in_discussion','quotation_sent','converted','closed') NOT NULL DEFAULT 'new',
  source_page VARCHAR(300) NULL,
  ip_hash CHAR(32) NULL,
  consent_version VARCHAR(40) NULL,
  consent_at DATETIME NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY enquiries_reference (reference),
  KEY enquiries_status (status, created_at),
  KEY enquiries_created (created_at),
  KEY enquiries_ip (ip_hash, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS enquiry_notes (
  id CHAR(36) NOT NULL PRIMARY KEY,
  enquiry_id CHAR(36) NOT NULL,
  author_id CHAR(36) NULL,
  body TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY enquiry_notes_enquiry (enquiry_id),
  CONSTRAINT enquiry_notes_enquiry_fk FOREIGN KEY (enquiry_id) REFERENCES enquiries (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- audit log ----------
CREATE TABLE IF NOT EXISTS activity_logs (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  actor_id CHAR(36) NULL,
  action VARCHAR(60) NOT NULL,
  entity VARCHAR(60) NOT NULL,
  entity_id VARCHAR(120) NULL,
  details LONGTEXT NOT NULL CHECK (JSON_VALID(details)),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY activity_logs_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- requests about personal data (DPDP Act 2023: withdraw consent, access, correction, erasure, nomination, grievance) ----------
CREATE TABLE IF NOT EXISTS privacy_requests (
  id CHAR(36) NOT NULL PRIMARY KEY,
  reference VARCHAR(20) NOT NULL,
  request_type ENUM('withdraw','access','correct','erase','nominate','grievance') NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(254) NOT NULL,
  enquiry_reference VARCHAR(20) NULL,
  details TEXT NULL,
  status ENUM('open','done','declined') NOT NULL DEFAULT 'open',
  outcome TEXT NULL,
  resolved_at DATETIME NULL,
  ip_hash CHAR(32) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY privacy_requests_reference (reference),
  KEY privacy_requests_status (status, created_at),
  KEY privacy_requests_ip (ip_hash, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
