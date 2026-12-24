# CareSync — Next-Gen Telehealth & Specialist Care Booking Platform

CareSync is a full-stack telehealth and specialist care booking web application built with Next.js App Router, React, TypeScript, and Tailwind CSS. It connects patients with verified medical specialists through searchable directories, department browsing, slot-based appointment booking, SSLCommerz checkout, role-based dashboards (Patient, Operator/Doctor, and Admin), and a Gemini-powered AI Health Assistant.

## Live Demo

| Resource | URL | Status |
| --- | --- | --- |
| **Client Deployment** | https://caresync-client-xi.vercel.app | Current production client configured with backend proxy |
| **Backend API** | https://caresync-server-beryl.vercel.app | Current production API base URL |
| **Backend Health Endpoint** | https://caresync-server-beryl.vercel.app/api/health | Public API health check |
| **Assignment Submission URL** | https://caresync-health.vercel.app | Provided separately; deployment alignment verification pending |

> **Note:** `https://caresync-client-xi.vercel.app` and `https://caresync-health.vercel.app` are different URLs. Confirm in Vercel whether `caresync-health.vercel.app` is aliased to the same deployment before final submission.

## Repository Links

- **Frontend (`caresync-client`):** https://github.com/shourikhoqueshommridho/caresync-client
- **Backend (`caresync-server`):** https://github.com/shourikhoqueshommridho/caresync-server

## Project Overview

CareSync streamlines specialist discovery and telehealth consultation scheduling across three account roles:

- **Patients** browse verified doctors and departments, book available time slots, complete checkout via SSLCommerz (`BDT`), manage appointments, inspect payment history, and upload a profile picture.
- **Operators / Doctors** manage their public profile, department assignment, consultation schedule slots, patient consultation queue (`CONFIRMED → IN_PROGRESS → COMPLETED`), and earnings analytics once approved by an Admin.
- **Administrators** oversee platform statistics, approve or reject operator accounts, manage users (search, filter, paginate, activate/deactivate, update roles), manage departments, audit verified transactions, and upload their own profile picture.

## Key Features

### Implemented Features
- **Responsive Homepage & Navigation:** CareSync header with `Home`, `Find Specialists`, `Clinics & Departments`, `How It Works`, and `AI Health Assistant`, authenticated user menu with avatar and role badge, mobile drawer navigation, and footer with quick links (`Home`, `Find Specialists`, `Clinics & Departments`, `About Us`, `Contact Us`) and healthcare disclaimer.
- **About Us (`/about`):** Dedicated page with an About CareSync introduction, Who We Are, Mission & Vision, Core Values, role-based platform benefits (Patients, Doctors/Operators, Administrators), clearly labeled demo advisory profiles (illustrative only — not real doctors or licensed medical professionals), Why Choose CareSync, and a call-to-action section. Linked directly from the Footer's **About Us** quick link.
- **Specialist Directory (`/find-specialists`):** Live search, department filtering, location and condition filtering, consultation fee range filters, sorting, server-side pagination, and specialist profile links (`/doctors/[id]`).
- **Clinics & Departments (`/departments`, `/departments/[slug]`):** Dynamic department listing and department-specific specialist directories backed by `GET /api/departments` and `GET /api/doctors?department=<slug>`.
- **Appointment Booking (`/book-appointment/[doctorId]`):** Slot selection from real operator schedules, consultation mode selection (`video`, `in-person`, or both), server-authoritative pricing (`BDT 500` / `1,000` / `1,500`), reservation flow, and handoff to SSLCommerz payment initiation.
- **Authentication & Session Management (`/login`, `/register`, `/auth/callback`):** Email/password registration (Patient or Operator with department selection), email/password login, Google OAuth callback support, access-token refresh session restoration, and logout. GitHub auth options have been removed from Sign In and Sign Up.
- **Contact Us (`/contact`):** Responsive support inquiry page connected directly to `POST /api/contact` with category selection (`APPOINTMENT_SUPPORT`, `PAYMENT_ISSUES`, `TECHNICAL_SUPPORT`, `GENERAL_INQUIRY`), client-side validation, rate-limit handling (`429`), and submission confirmation feedback.
- **Patient Dashboard (`/patient/dashboard`):** Live overview, upcoming and past appointments with cancellation support, payment history table, and server-side profile picture upload.
- **Operator Dashboard (`/operator/dashboard`, `/operator/pending-approval`):** Approval-gated dashboard with professional profile draft/submission workflow (`/api/doctor-profiles/me`), schedule slot CRUD (create, edit, deactivate), patient queue status transitions, operator analytics & earnings, department assignment, and server-side profile picture upload.
- **Admin Dashboard (`/admin/dashboard`):** Live platform overview metrics, Operator Approvals workflow (Pending / Approved / Rejected with confirmation modal), Doctor Professional Profile Verifications (separate from operator account approval), User Management (search, role/status filters, pagination, status/role updates with self/last-admin guards), Department Management, Transactions audit table (`ALL`, `BDT`, `USD`, `EUR`, `GBP` filters with verified `PAID` revenue summary), and Admin Profile picture upload.
- **Shared Server-Side Profile Picture Upload:** Reusable `OperatorProfileAvatarSection` used by Patient, Operator, and Admin profiles with JPG/JPEG/PNG/WebP validation, local preview, server-side upload via `POST /api/profile/me/avatar` (max 2 MB decoded image), retry-save support, and immediate `AuthProvider` synchronization across the Profile view, Dashboard header, and Navbar.
- **SSLCommerz Payment Flow (`/payment/result`):** Initiates checkout through the backend in `BDT`, redirects to SSLCommerz, restores the authenticated session after callback, and displays verified payment status.
- **AI Health Assistant (`/ai-health-assistant`):** Interactive chat UI backed by the server-side Gemini integration with emergency symptom screening, rate-limit handling, and medical disclaimers (session-only; conversations are not stored in MongoDB).

### Partial or Not Yet Implemented
- **Medical Records & Prescriptions:** Patient dashboard shows an empty notice (`No records API available yet`); Operator prescription creation and downloadable consultation notes are not implemented.
- **Avatar Removal Button:** The backend supports clearing `profileImage` (`avatarUrl: ""`), but the shared avatar UI does not currently expose a Remove Picture button.
- **Saved Specialists / Wishlist:** Heart toggle on specialist cards works in React component state only and does not persist across page reloads.
- **Footer Social Links:** Icons render with `"Social links coming soon"` placeholder text (links not configured).
- **Optional Enhancements Not Implemented:** Persistent theme toggle and downloadable PDF payment invoices/receipts.

## User Roles

| Role | Access Scope | Main Capabilities |
| --- | --- | --- |
| **PATIENT** | `/patient/dashboard`, booking & payment routes | Browse specialists, book/cancel eligible appointments, pay via SSLCommerz, view payment history, upload avatar |
| **OPERATOR** | `/operator/dashboard`, `/operator/pending-approval` | Manage professional profile & verification submission, department, schedule slots, patient queue transitions, and analytics (requires `APPROVED` status) |
| **ADMIN** | `/admin/dashboard` | Manage operator approvals, doctor profile verifications, users (role/status), departments, transaction audits, overview metrics, and own avatar |

## Demo Login Credentials

These credentials are provided for evaluator/demo access. Password placeholders remain in place until dedicated temporary demo passwords are configured:

| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `shourikshommridho@gmail.com` | `[Temporary demo password]` |
| **Operator / Doctor** | `azharulh506@gmail.com` | `[Temporary demo password]` |
| **Patient** | `azharul506@gmail.com` | `[Temporary demo password]` |

> No real account passwords or secrets are committed in this repository. Replace the placeholders with dedicated temporary demo passwords and verify that each account has the expected role and approval status before sharing with evaluators.

## Technology Stack

Versions verified from `caresync-client/package.json`:

| Category | Technology | Version |
| --- | --- | --- |
| Framework | Next.js (App Router) | `16.5.3` |
| UI Library | React / React DOM | `19.3.1` |
| Language | TypeScript | `^5` |
| Styling | Tailwind CSS / `@tailwindcss/turbopack` | `4.3.3` |
| Icons | `lucide-react` | `^1.94.0` |
| Compiler | `babel-plugin-react-compiler` | `1.0.0` |
| Linting | ESLint / `eslint-config-next` | `^10` / `16.5.3` |

## Screenshots & Visual Assets

Dedicated application dashboard screenshots are not yet committed to the repository. The `public/images/` directory currently contains real static UI artwork used across the app, including `public/images/hero-doctor.png`, `public/images/hospital.png`, `public/images/clinic-central-medical.jpg`, `public/images/clinic-diagnostic-pavilion.jpg`, `public/images/clinic-family-wellness.jpg`, `public/images/clinic-specialty-hub.jpg`, and specialist portraits `public/images/doctor-1.png` through `public/images/doctor-8.png`.

## Installation & Local Setup

Use PowerShell on Windows:

```powershell
# 1. Clone the repository
git clone https://github.com/shourikhoqueshommridho/caresync-client.git

# 2. Navigate to the client directory
cd caresync-client

# 3. Install dependencies
npm install

# 4. Create a local environment file (.env.local)
New-Item -Path .env.local -ItemType File -Force
```

Add the environment variables listed in the next section to `.env.local`, then run:

```powershell
# Start local development server
npm run dev

# Run ESLint
npm run lint

# Run strict TypeScript check (no emit)
npx tsc --noEmit --incremental false

# Build for production
npm run build
```

Open `http://localhost:3000` in your browser once `npm run dev` starts.

## Environment Variables

Configure these in `.env.local` for local development and in Vercel Project Settings for production. **Never commit `.env*` files or place private secrets in `NEXT_PUBLIC_*` variables**, because `NEXT_PUBLIC_*` values are bundled and exposed to the browser.

| Variable Name | Exposure | Required | Purpose |
| --- | --- | --- | --- |
| `API_PROXY_TARGET` | Server-side (Next.js config) | Optional | Target backend origin for `/api/:path*` rewrites in `next.config.ts`. Defaults to `https://caresync-server-beryl.vercel.app`. |
| `NEXT_PUBLIC_API_URL` | Public (browser) | Optional | Optional explicit API base URL read in `src/lib/auth.ts`. Leave empty to use same-origin `/api/*` proxy rewrites. |

> **Server-Side Avatar Uploads:** The client no longer uses `NEXT_PUBLIC_IMGBB_API_KEY`. Profile pictures are uploaded to the CareSync backend (`POST /api/profile/me/avatar`), which handles validation and ImgBB integration server-side using `IMGBB_API_KEY`.

## API Integration

`next.config.ts` configures a same-origin rewrite proxy:

```ts
source: "/api/:path*"
destination: `${API_PROXY_TARGET}/api/:path*`
```

When `NEXT_PUBLIC_API_URL` is omitted, client requests call relative `/api/*` paths, which Next.js forwards to `API_PROXY_TARGET` (defaulting to `https://caresync-server-beryl.vercel.app`). This keeps browser requests same-origin and simplifies cookie-based refresh session handling.

## Authentication & Security

- `AuthProvider` (`src/components/auth/AuthProvider.tsx`) manages authenticated user state, in-memory access tokens, session refresh via `/api/auth/refresh`, and profile synchronization via `/api/auth/me`.
- Authenticated requests attach Bearer tokens via `fetchWithAuth` and retry once after token refresh on `401`.
- Role-aware navigation routes users to `/patient/dashboard`, `/operator/dashboard` (or `/operator/pending-approval`), or `/admin/dashboard`.
- Destructive or sensitive dashboard actions use custom React confirmation modals instead of native browser `alert()`, `confirm()`, or `prompt()` dialogs.
- External avatar URLs are validated with `isSafeHttpUrl()` (`http:`/`https:`, max 500 chars) before rendering or saving.
- **Google OAuth origin alignment:** When using same-origin `/api/*` proxy rewrites (`NEXT_PUBLIC_API_URL` empty), ensure the backend's `GOOGLE_CALLBACK_URL` and Google Cloud Console authorized redirect URI point to the frontend origin's `/api/auth/google/callback` so the `caresync_google_oauth_state` cookie matches hosts across the redirect.

## Payment Integration

- Appointment checkout initiates SSLCommerz payment sessions through the CareSync backend (`POST /api/payments/sslcommerz/initiate`) with `BDT` currency enforcement on the server.
- After completing, failing, or cancelling payment at the gateway, users return to `/payment/result`.
- The payment result page restores the user's authentication session and queries the backend for the verified payment status rather than trusting URL query parameters alone.
- Live end-to-end SSLCommerz sandbox execution should be verified manually in the target deployment before final grading.

## AI Health Assistant

- The `/ai-health-assistant` page provides a multi-turn chat interface connected to `POST /api/ai-health-assistant`.
- The backend forwards non-emergency prompts to Google Gemini server-side using `GEMINI_API_KEY`, handles timeouts and rate limits (`429`), and screens for urgent symptoms before invoking the model.
- Responses display a prominent medical disclaimer stating that the assistant provides general health education only and does not diagnose, prescribe, or replace professional medical care.

## Available Scripts

| Script | Command | Purpose |
| --- | --- | --- |
| `dev` | `npm run dev` | Starts the Next.js development server (`next dev`) |
| `build` | `npm run build` | Builds the production application (`next build`) |
| `start` | `npm run start` | Runs the compiled production server (`next start`) |
| `lint` | `npm run lint` | Runs ESLint (`eslint`) |

## Project Structure

```text
caresync-client/
├── public/
│   └── images/                  # Static clinic, hero, and specialist artwork
├── src/
│   ├── app/                     # Next.js App Router pages
│   │   ├── about/               # About Us page (linked from Footer Quick Links)
│   │   ├── admin/               # Admin dashboard route
│   │   ├── ai-health-assistant/ # AI Health Assistant page & components
│   │   ├── auth/callback/       # Google OAuth callback handler
│   │   ├── book-appointment/    # [doctorId] booking & checkout flow
│   │   ├── contact/             # Contact Us page (connected to POST /api/contact)
│   │   ├── departments/         # Clinics & Departments list + dynamic [slug] directory
│   │   ├── doctors/             # [id] specialist detail page
│   │   ├── find-specialists/    # Searchable/filterable specialist directory
│   │   ├── how-it-works/        # Platform workflow guide
│   │   ├── login/               # Login page
│   │   ├── operator/            # Operator dashboard & pending-approval pages
│   │   ├── patient/             # Patient dashboard page
│   │   ├── payment/result/      # Post-SSLCommerz payment status & session restore
│   │   ├── privacy-policy/      # Privacy Policy page
│   │   ├── register/            # Patient/Operator registration page
│   │   └── terms-of-service/    # Terms of Service page
│   ├── components/
│   │   ├── auth/                # AuthProvider & protected session logic
│   │   ├── dashboard/           # Patient, Operator, and Admin dashboard modules
│   │   ├── Footer.tsx
│   │   ├── Navbar.tsx
│   │   ├── Specialists.tsx      # Dynamic Featured Doctors section (GET /api/doctors/featured)
│   │   └── UserAvatar.tsx       # Safe avatar rendering with URL-tracked fallback
│   └── lib/                     # Typed API helpers (auth, admin, contact, doctor-profile, payments, routes)
├── next.config.ts               # Rewrites /api/* proxy & Turbopack/React Compiler config
└── package.json
```

## Important Notes

- Node.js and npm must be installed locally to run `lint`, `tsc`, and `build`; live deployment checks and production smoke tests should be completed after pushing changes to `origin/main`.
- Configure `IMGBB_API_KEY` on the **backend server** (`caresync-server`) for profile picture uploads; do not place it in `caresync-client` environment variables.
- Replace the demo credential placeholders in this README with verified evaluator accounts before submitting.
