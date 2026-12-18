<div align="center">

# 🏠 YUDO OT

**Kenya's Smart Digital Rental Marketplace**

Find, book, rent and manage residential properties across Kenya — all in one secure, transparent platform.

`React 19` · `Vite` · `Tailwind CSS 4` · `TypeScript` · `Django` · `Django REST Framework` · `M-Pesa Daraja`

</div>

---

## 📖 Overview

YUDO OT is an innovative digital rental marketplace designed to simplify the process of finding, booking, renting, and managing residential properties across Kenya.

The platform connects tenants with verified landlords through a secure, transparent, and user-friendly online ecosystem, digitizing the entire rental experience from search to payment and property management.

Listings range from **KSh 2,500 single rooms** to **premium apartments worth KSh 30,000 and above**, while landlords get a powerful dashboard to advertise vacant units, monitor tenants, receive payments, and manage their properties in real time.

---

## ✨ Key Features

### 🧑‍💼 For Tenants

- **Advanced property search** — filter by county, town, area, property type, rooms and budget
- **Wide price range** — from KSh 2,500 single rooms to premium apartments worth KSh 30,000+
- **Online booking** — book viewings and reserve units without phone-tag
- **Secure, transparent experience** — verified listings and trusted landlords

### 🏘️ For Landlords

- **Powerful dashboard** to advertise vacant units
- **Tenant monitoring** and management in real time
- **Payment receiving & tracking** — including integrated M-Pesa STK Push payments
- **Full property management tools** — leases, notifications and analytics

### 🛡️ For Administrators

- **Admin console** for platform-wide oversight
- **User management** across tenants, landlords and caretakers
- **Listing verification** — review and approve property listings before they go live

### ⚙️ Platform Capabilities

- Verified landlords and trusted listings
- Integrated payment systems (M-Pesa Daraja / STK Push)
- Real-time notifications
- Analytics and smart property management tools

---

## 🖼️ App Preview — The User Journey

### 1️⃣ Home — Search thousands of verified listings

The landing page greets every visitor with the property search engine: pick a county, town, property type, number of rooms and budget, and browse matching verified listings across Kenya.

![YUDO OT home page with property search](docs/screenshots/01-home.png)

### 2️⃣ Tenant Sign Up — Create an account in seconds

New users register with their name, email and password. The form validates entries in real time and confirms the password before creating the account.

![Tenant sign up form](docs/screenshots/02-signup-filled.png)

### 3️⃣ Sign In — Welcome back

Returning users sign in with their email and password. A success message confirms authentication and the navbar now shows the user's account.

![Tenant sign in form](docs/screenshots/04-signin.png)

### 4️⃣ Tenant Dashboard — Your rental hub

After signing in, tenants land in their personal dashboard where they can track bookings, saved properties, leases and notifications.

![Tenant dashboard](docs/screenshots/05-tenant-dashboard.png)

### 5️⃣ Admin Console — Platform oversight

Administrators sign in through the dedicated manager portal (`/admin/signin`) and get a console with platform-wide statistics, user management and listing verification.

![Admin dashboard overview](docs/screenshots/07-admin-dashboard.png)

### 6️⃣ User Management — Every account at a glance

Admins can review, search and manage all platform accounts — tenants, landlords, caretakers and property managers.

![Admin user management](docs/screenshots/09-admin-users.png)

### 7️⃣ Listing Verification — Quality control

New property submissions are reviewed and approved by administrators before appearing in public search results, keeping the marketplace trusted.

![Admin listing verification](docs/screenshots/10-admin-listings.png)

---

## 🗺️ User Journey at a Glance

```
Visitor ──▶ Search listings (Home) ──▶ Sign Up ──▶ Sign In ──▶ Tenant Dashboard
                                                                    │
Landlord ──▶ Access Gate ──▶ Landlord Dashboard ◀── Admin approves ─┤
                                                                    │
Platform Admin ──▶ /admin/signin ──▶ Admin Console ──▶ Users & Listing Verification
```

---

## 🏗️ Project Structure

```
yudo-ot/
├── src/                     # React frontend
│   ├── api/                 # API clients (REST, auth, leases, notifications)
│   ├── Images/              # Static assets
│   ├── App.tsx              # Root app with routing
│   ├── TenantDashboard.tsx  # Tenant portal
│   ├── LandlordDashboard.tsx# Landlord portal
│   ├── AdminDashboard.tsx   # Admin console
│   └── AdminSignIn.tsx      # Manager portal sign-in
├── backend/                 # Django backend
│   ├── accounts/            # Users, roles, authentication
│   ├── properties/          # Listings, images, reviews
│   ├── leases/              # Leases & M-Pesa payments
│   ├── notifications/       # Real-time notifications
│   ├── grievances/          # Tenant grievances
│   └── config/              # Django settings & routing
├── database/
│   └── migrations/          # SQL migrations
├── scripts/                 # Utility scripts
└── docs/screenshots/        # App preview images
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- Python 3.12+ (a `.venv` is used for the backend)
- pnpm or npm

### Frontend

```bash
pnpm install        # or: npm install
pnpm dev            # starts Vite on http://localhost:3000
```

### Backend

```bash
pnpm server:install      # pip install -r backend/requirements.txt
pnpm server:migrate      # apply Django migrations
pnpm server:seed         # load demo property listings
pnpm server              # Django on http://127.0.0.1:8100
```

The Vite dev server proxies `/api/*` requests to the Django backend automatically.

### Environment

Copy `.env.example` to `.env.local` and fill in:

- `DJANGO_API_URL` — backend URL (default `http://127.0.0.1:8100`)
- M-Pesa Daraja credentials (optional — enables STK Push payments)

---

## 🧭 Our Mission

YUDO OT aims to become **Kenya's leading online rental platform** by digitizing the rental experience through advanced property search, online booking, integrated payment systems, real-time notifications, analytics, and smart property management tools.

## 🔭 Vision

A secure, transparent, and user-friendly online ecosystem where every tenant in Kenya can find their ideal home and every landlord can manage their properties with ease.

---

<div align="center">

© 2026 YUDO OT. All rights reserved.

</div>
