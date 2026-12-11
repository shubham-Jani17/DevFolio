# DevFolio — Product Requirements, Application Flow & Rules

## 1. Overview & Architecture

DevFolio is a frontend-only portfolio and integrated Admin Management System built with **React 19**, **Vite 8**, **Motion (`motion/react`)**, and **Lucide Icons (`lucide-react`)** inside `shubham-portfolio/`.

- **Strict Frontend-Only Persistence:** All editable content, form submissions, and admin credentials are stored locally in `window.localStorage` via [portfolioStorage.js](shubham-portfolio/src/shared/storage/portfolioStorage.js) and synchronized in real time across components using the `devfolio:content-updated` custom event and `storage` events.
- **No Backend / No Mock Data:** No backend, database, or external API is used. Where data is not yet configured or submitted, explicit empty or unavailable states are rendered.

---

## 2. Routing & Navigation Flow

Routing is hash-based in [App.jsx](shubham-portfolio/src/App.jsx) and [AdminRouter.jsx](shubham-portfolio/src/admin/routes/AdminRouter.jsx):

```text
window.location.hash
├── "" / "#hero" / "#about" / ...  ──▶ Public Portfolio Home (Hero, About, Experience, Projects, Skills, Contact)
├── "#/projects"                   ──▶ AllProjectsPage (Search, Main Tech filter, Sort)
├── "#/experience"                 ──▶ AllExperiencesPage (Full career archive)
└── "#/admin" / "#/admin/*"        ──▶ AdminRouter (Isolated .admin-root shell)
     ├── "#/admin/dashboard"       ──▶ DashboardPage (Live counts, quick actions, section overview)
     ├── "#/admin/about"           ──▶ AboutManagementPage (Biography, portrait, merged Education Journey)
     ├── "#/admin/career/journey"  ──▶ CareerManagementPage (Career milestones & automatic timeline)
     ├── "#/admin/career/experience" ▶ Placeholder (Reserved for separate Experience module)
     ├── "#/admin/projects"        ──▶ ProjectsManagementPage (Projects table & CRUD)
     ├── "#/admin/skills-workflow/skills"      ──▶ SkillsWorkflowManagementPage (Frontend, Backend, Tools)
     ├── "#/admin/skills-workflow/automation"  ──▶ SkillsWorkflowManagementPage (Automation)
     ├── "#/admin/contact"         ──▶ ContactManagementPage (Inbox + Contact Settings)
     ├── "#/admin/settings"        ──▶ SettingsManagementPage (Account & Security + Hero Section)
     └── "#/admin/login"           ──▶ LoginPage (Frontend session placeholder)
```

---

## 3. Core Flows

### 3.1 Public Portfolio Flow
1. **Hero:** Displays headline, description, CTA, optional resume link, `.png`/`.jpeg` portrait with pointer-tilt interaction, and visible social links.
2. **About & Education Journey:** Displays portrait, biography paragraphs (or empty state), and a horizontal chronological education timeline (`Academic Progression`) with interactive milestone previews.
3. **Career & Experience:** Displays up to `INITIAL_VISIBLE_EXPERIENCES` (3) flip-cards ordered newest-first, with `View All Experience` linking to `#/experience`.
4. **Projects:** Displays up to `INITIAL_VISIBLE_PROJECTS` (3) animated mosaic cards (home showcase cap `MAX_PROJECTS = 6`), with `View More Work` linking to `#/projects`.
5. **Skills & Workflows:** Two-level tabbed navigation (`Tech Skills` → `Frontend` / `Backend` / `Tools`, and `Automations`) rendering a seamless horizontal marquee that pauses on hover and touch and resumes from the paused position.
6. **Contact:** Validates `name`, `email`, `subject`, and `message`, persists submissions to `localStorage` via `addContactMessage`, and triggers the letterbox confirmation animation.

### 3.2 Admin System Flow
1. **Persistent Layout:** `248px` collapsible sidebar (`64px` collapsed with tooltips, mobile slide-out drawer) + persistent top navbar with sidebar toggle, dynamic breadcrumbs, and administrator menu (`Settings`, `View Portfolio`, `Logout`).
2. **Dashboard:** Derives counts exclusively from existing portfolio data and `localStorage` (Projects, Education, Experience, Skills, Workflows, Contact Messages).
3. **About & Education (`#/admin/about`):** Manages headings, `.png`/`.jpeg` portrait, formatted biography paragraphs, and **Education Journey** (`School / University Name`, `Field of Study`, `Start Date`, `End Date`, `Ongoing / Present`).
4. **Career Journey (`#/admin/career/journey`):** Manages roles, organizations, work modes, `Present` status, descriptions, tech stack, and contributions with automatic timeline position recalculation.
5. **Projects (`#/admin/projects`):** Searchable, filterable table with display ordering, visibility toggles, cover image upload, tech stack, features, GitHub URL, and Live Demo URL. (Academic projects remain separate.)
6. **Skills & Workflow (`#/admin/skills-workflow/*`):** Category-filtered CRUD (`Frontend`, `Backend`, `Tools`, `Automation`) supporting built-in SVG logos (`SkillLogo`) or custom uploaded logos, visibility, and display ordering.
7. **Contact (`#/admin/contact`):**
   - **Inbox:** Displays real public form submissions with search, status filtering (`Active`, `Unread`, `Read`, `Archived`), read/unread toggles, archive, and confirmed deletion. Sidebar shows the live unread count.
   - **Contact Settings:** Edits public contact eyebrow, heading, intro paragraphs, and optional email, availability, and location.
8. **Settings (`#/admin/settings`):**
   - **Account & Security:** Single unified card requiring **Current Password** verification before unlocking `New Admin Email` or `New Password` / `Confirm Password` updates, with inline eye toggles inside each password field and an inline **`Forgot password?`** 6-digit local recovery flow.
   - **Hero Section:** Manages Hero `.png`/`.jpeg` portrait and Social Media Links CRUD (platform, label, URL validation, visibility, ordering).

---

## 4. Mandatory Rules & Constraints

### 4.1 Ordering Rules (`src/shared/rules/orderingRules.js`)
- **Education Timeline (`sortEducationAscending`):** Sorted chronologically **ascending** (`oldest → latest / ongoing`). Records marked `isCurrent` are placed last so the rightmost node on the horizontal timeline is always the latest/current milestone. Manual reordering is disallowed.
- **Career / Experience (`sortExperiencesDescending`):** Sorted **descending** by `startDate` (`YYYY-MM`), tie-broken by `createdAt` descending. Timeline positions recalculate automatically on create, edit, or delete. Manual reordering is disallowed.
- **Projects & Skills:** Ordered manually via Up/Down controls in the admin interface; hidden items (`visible === false`) are excluded from public views.

### 4.2 Validation & Media Rules (`src/shared/utils/validation.js`)
- **Portraits (Hero & About):** Restricted to `.png` and `.jpeg` (`.jpg`) files (`image/png`, `image/jpeg`), maximum `2 MB`.
- **Other Images (Projects & Skill Logos):** Valid image files, maximum `2 MB`.
- **URLs:** Must use `https://`, `http://`, `mailto:`, `#anchor`, or `/path`.
- **Date Ranges:** `End Date` must be on or after `Start Date` unless `Ongoing / Present` is checked.
- **Admin Passwords:** Minimum 8 characters; confirmation must match.

### 4.3 Design & Isolation Rules
- **Theme Alignment:** Both the public portfolio and admin workspace use the light theme palette (`#f4f4f5` background, `#ffffff` surface, `#e4e4e7` borders, `#1a1917` ink, `#262e23` accent).
- **CSS Isolation:** All admin styles are scoped under `.admin-root` in [admin.css](shubham-portfolio/src/admin/styles/admin.css) so public portfolio styles, animations, and responsive layouts in [index.css](shubham-portfolio/src/index.css) remain unaffected.
- **Data Integrity:** Never generate mock, fake, or placeholder portfolio records. Always display empty states when no records exist.
