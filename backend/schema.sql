-- DevFolio TiDB Cloud / MySQL Schema
-- Run in TiDB Cloud SQL Editor for the `devfolio` database

CREATE DATABASE IF NOT EXISTS devfolio;
USE devfolio;

-- 1. Admin Table
CREATE TABLE IF NOT EXISTS admin (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) UNIQUE DEFAULT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Admin OTPs Table (6-digit expiring OTP verification)
CREATE TABLE IF NOT EXISTS admin_otps (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(100) NOT NULL,
    otp_code VARCHAR(10) NOT NULL,
    expires_at DATETIME NOT NULL,
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_admin_otps_email (email)
);

-- 3. Hero Content (Profile Management)
CREATE TABLE IF NOT EXISTS hero_content (
    id INT PRIMARY KEY,
    name VARCHAR(150) DEFAULT 'Shubham Jani',
    title_line_1 VARCHAR(150) DEFAULT 'software designer',
    title_line_2 VARCHAR(150) DEFAULT '& developer.',
    subtitle TEXT,
    cta_label VARCHAR(100) DEFAULT 'See My Works →',
    cta_href VARCHAR(255) DEFAULT '#projects',
    resume_label VARCHAR(100) DEFAULT '',
    resume_url VARCHAR(500) DEFAULT '',
    portrait_src LONGTEXT,
    portrait_alt VARCHAR(255) DEFAULT '',
    social_links JSON,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 4. About Content (About Management)
CREATE TABLE IF NOT EXISTS about_content (
    id INT PRIMARY KEY,
    heading VARCHAR(150) DEFAULT 'About',
    education_heading VARCHAR(150) DEFAULT 'Academic Progression',
    portrait_src LONGTEXT,
    portrait_alt VARCHAR(255) DEFAULT '',
    bio_paragraphs JSON,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 5. Education Records (About Timeline)
CREATE TABLE IF NOT EXISTS education_records (
    id VARCHAR(100) PRIMARY KEY,
    qualification VARCHAR(200) NOT NULL,
    institution VARCHAR(200) NOT NULL,
    start_date VARCHAR(20) DEFAULT '',
    end_date VARCHAR(20) DEFAULT '',
    is_current BOOLEAN NOT NULL DEFAULT FALSE,
    duration VARCHAR(100) DEFAULT '',
    visible BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Skills & Workflows Table
CREATE TABLE IF NOT EXISTS skills (
    id VARCHAR(100) PRIMARY KEY,
    category VARCHAR(50) NOT NULL,
    name VARCHAR(100) NOT NULL,
    logo_key VARCHAR(100) DEFAULT '',
    logo_src LONGTEXT,
    visible BOOLEAN NOT NULL DEFAULT TRUE,
    display_order INT NOT NULL DEFAULT 0,
    INDEX idx_skills_category (category)
);

-- 7. Career Records Table
CREATE TABLE IF NOT EXISTS career_records (
    id VARCHAR(100) PRIMARY KEY,
    job_title VARCHAR(150) NOT NULL,
    company_name VARCHAR(150) NOT NULL,
    work_mode VARCHAR(100) DEFAULT '',
    start_date VARCHAR(20) DEFAULT '',
    end_date VARCHAR(20) DEFAULT '',
    is_present BOOLEAN NOT NULL DEFAULT FALSE,
    duration VARCHAR(100) DEFAULT '',
    description TEXT,
    tech_stack JSON,
    contributions JSON,
    visible BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 8. Projects Table
CREATE TABLE IF NOT EXISTS projects (
    id VARCHAR(100) PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    subtitle VARCHAR(255) DEFAULT '',
    category VARCHAR(100) DEFAULT '',
    main_tech VARCHAR(100) DEFAULT '',
    description TEXT,
    cover_image LONGTEXT,
    cover_alt VARCHAR(255) DEFAULT '',
    tech_stack JSON,
    features JSON,
    github_url VARCHAR(500) DEFAULT '',
    live_url VARCHAR(500) DEFAULT '',
    links JSON,
    visible BOOLEAN NOT NULL DEFAULT TRUE,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 9. Contact Settings Table
CREATE TABLE IF NOT EXISTS contact_settings (
    id INT PRIMARY KEY,
    eyebrow VARCHAR(150) DEFAULT 'Get in Touch',
    heading VARCHAR(150) DEFAULT 'Say hey.',
    copy_paragraphs JSON,
    email VARCHAR(150) DEFAULT '',
    availability VARCHAR(200) DEFAULT '',
    location VARCHAR(150) DEFAULT '',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 10. Contact Messages Inbox Table
CREATE TABLE IF NOT EXISTS messages (
    id VARCHAR(100) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL,
    subject VARCHAR(255) NOT NULL DEFAULT '',
    message TEXT NOT NULL,
    `read` BOOLEAN NOT NULL DEFAULT FALSE,
    archived BOOLEAN NOT NULL DEFAULT FALSE,
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 11. Portfolio Settings Table
CREATE TABLE IF NOT EXISTS portfolio_settings (
    id INT PRIMARY KEY,
    general JSON,
    appearance JSON,
    admin_appearance JSON,
    layout JSON,
    animations JSON,
    seo JSON,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 12. Analytics Table
CREATE TABLE IF NOT EXISTS analytics (
    id INT AUTO_INCREMENT PRIMARY KEY,
    total_views INT DEFAULT 0,
    unique_visitors INT DEFAULT 0,
    visitor_ids JSON,
    last_view_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
