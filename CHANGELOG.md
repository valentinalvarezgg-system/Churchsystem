# Changelog

## [2.6.0] - 2026-05-28

### ✨ Added
- **Plans System** — LIDER / CULTO / CONSOLIDACION / ADMINISTRACION / GENERAL
- **UpgradeGate** — upgrade screen when the module is not in the plan
- **usePlan hook** — detects available modules from the backend
- **Church Tokens** — format `IGL-XXXX-XXXX`, shareable by the pastor
- **TokenIglesiaAdmin** — panel in Settings to view/copy/regenerate the token
- **TokenIglesiaInput** — field in Registration and My Profile to join/change church
- **Email verification** — 6-digit code with individual inputs and auto-submit
- **Code email** — dark HTML template with large digits (Resend)
- **Welcome email** — template with a sign-in button after verification
- **6 test profiles** — 2 churches with fixed tokens for testing
- **GitHub Actions CI/CD** — automatic deploy on every push to main

### 🎨 Improved
- **Bottom nav mobile** — 24px icons, 14px text, centered, 68px height
- **Safari iOS** — crash fix due to `Notification` API not being available
- **Executive View** — bar charts, recent activity feed, personalized greeting

### 🐛 Fixed
- `Can't find variable: Notification` in Safari iOS
- Bottom nav off-center on mobile
- Small icons in the mobile menu

## [Pre-Release Beta 2.5] - 2026-05-26

### ✨ Added
- **Toast Notification System** — Global toast with 4s auto-close, pause on hover, dismiss button
- **Modal System** — Reusable modal + ConfirmModal, Escape key, overlay blur
- **Bug Reporter** — Floating "?" button with modal and email sending via Resend
- **Premium Dashboard** — Executive view `/premium` with 5 KPI cards for PASTOR_GENERAL
- **Promo Codes Admin** — Full CRUD at `/promo-codes` to manage promo codes
- **OAuth Skeleton** — Google/Apple endpoints (full integration pending)
- **Layout Component** — Reusable component for admin pages
- **Notifications Banner** — Floating overlay with glass effect, doesn't push content

### 🎨 Improved
- **CSS System** — +500 lines: `.btn-danger`, `.btn-ghost`, `.spinner-xs`, `.empty-state`, `.skeleton`, `.table-responsive`, `.kpi-grid`
- **Responsive Design** — Grids collapse, sidebar overlay, adaptive landscape
- **Dark Mode** — Compatible with new components
- **Mobile UX** — Notifications banner, modals, and toasts optimized for mobile

### 🐛 Fixed
- Dashboard.jsx duplicate style (line 91)
- `/premium` link added to the sidebar menu
- Notifications banner no longer pushes content (position fixed)
- Build warnings removed

### 🔧 Backend
- `/stats/*` endpoints with real SQL queries (not mock)
- `promo_codes` table created in the DB
- `/bug-report` route with Resend email
- `/promo-codes` route for admin CRUD
- `/oauth` skeleton Google/Apple

### 📦 Dependencies
- Added: `resend@6.12.4` for email

---

## [Beta 2.4.1] - 2026-05-25

### Previous features
- People and groups system
- QR attendance control
- Dashboard with stats
- Messaging and alerts
- Calendar and events
- Reports and finances
- Basic multi-tenancy

---

**Format:** [Semantic Versioning](https://semver.org/)  
**Types:** Added, Changed, Deprecated, Removed, Fixed, Security
