# DevFolio

A full-stack personal software designer and developer portfolio featuring a clean, minimalist public showcase and a security-hardened Admin CMS for real-time content management.

## Overview

DevFolio pairs a responsive public portfolio with a private administrative dashboard backed by a cloud relational database. Every section on the public site—from biography and career milestones to projects, technical skills, and contact details—can be created, reordered, and updated live from the admin panel without redeploying code.

### Public Portfolio Features
- **Hero & Profile:** Dynamic headline, availability/profile metadata, resume link, and portrait showcase.
- **About & Education:** Structured personal biography, portrait framing, and chronological academic background.
- **Career Journey:** Unified career timeline combining work experience and professional milestones with interactive flip cards and a dedicated `/career` archive view.
- **Projects Showcase:** Filterable project cards with thumbnails, tech-stack tags, live demo links, repository links, and a full `/projects` directory.
- **Skills & Workflow:** Categorized technical stack with custom SVG skill badges alongside development workflow highlights.
- **Contact:** Direct inquiry form stored in the database and viewable in the admin inbox, paired with social links.
- **Clean History Routing:** Uses clean client-side paths (`/`, `/career`, `/projects`, `/admin`) with SPA rewrite support.

### Admin CMS & Security Features
- **Protected Authentication:** HttpOnly session cookies, encrypted/hashed credential storage, and brute-force login protection (5-attempt limit with a 2-hour lockout).
- **Account & Security Flash Card:** Multi-step modal triggered from the admin header requiring current password verification before modifying credentials, plus 6-digit email OTP verification for password resets and updates.
- **Flash-Card Content Creation:** Consistent pop-up modal forms for adding Career milestones, Education entries, Projects (with multipart image uploads), and Skills & Workflow items.
- **Automatic Default Seeding:** Initializes baseline portfolio records automatically on first server startup when database tables are empty.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, Vite, Tailwind CSS, Framer Motion, Lucide React |
| **Backend** | Python 3.11+, FastAPI, Uvicorn, SQLAlchemy, Pydantic |
| **Database** | TiDB Cloud Serverless (MySQL-compatible over TLS/SSL) |
| **Deployment** | Vercel (Frontend), Render (Backend) |

---

## Project Structure

```text
DevFolio/
├── backend/
│   ├── app.py                 # FastAPI routes, auth, OTP flow, seeding, and file uploads
│   ├── config.py              # Pydantic settings and environment loader
│   ├── database.py            # SQLAlchemy engine with TiDB Cloud SSL configuration
│   ├── models.py              # Database table definitions
│   ├── schema.sql             # SQL schema initialization script
│   ├── requirements.txt       # Python dependencies
│   ├── .python-version        # Python runtime version pin
│   └── .env.example           # Backend environment template
│
└── frontend/
    ├── src/
    │   ├── admin/             # Admin router, layouts, management pages, and flash-card modals
    │   ├── components/        # Reusable UI components (Navbar, Footer, cards, SkillLogo)
    │   ├── pages/             # Standalone public views (AllCareerPage, AllProjectsPage)
    │   ├── sections/          # Main landing page sections (Hero, About, Career, Projects, Skills, Contact)
    │   ├── shared/            # API client, storage hydration, navigation, ordering, and validation
    │   ├── App.jsx            # Root application router and data hydration
    │   └── main.jsx           # Application entry point
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── vercel.json            # SPA catch-all rewrite rules for Vercel
    └── .env.example           # Frontend environment template
