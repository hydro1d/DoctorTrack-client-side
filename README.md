# DoctTrackAppoint — Multi-Role Healthcare Portal (`DoctorTrack-client-side`)

> Companion Backend Repository: [DoctorTrack-server-side](https://github.com/hydro1d/DoctorTrack-server-side)

---

## 1. Project Overview & Problem Statement

**DoctTrackAppoint** is a production-oriented, multi-role healthcare appointment and clinical operations platform built for outpatient clinics, physicians, patients, and medical administrators.

### Problem Statement
Small-to-mid-sized outpatient clinics frequently rely on fragmented spreadsheets, phone bookings, and disjointed payment tracking—causing double-booked physician slots, delayed appointment approvals, unverified fee settlements, and zero visibility across clinical roles. **DoctTrackAppoint** solves this by unifying patient self-service booking, doctor schedule & slot workflows, SSLCommerz fee verification, and real-time clinic analytics inside a calm, role-isolated web platform.

---

## 2. Project Objectives

- Provide three strictly separated user portals (**Patient**, **Doctor**, **Admin**) backed by server-verified RBAC and JWT authentication.
- Eliminate double-booked appointments with live slot generation and database-level partial unique indexing.
- Integrate secure sandbox payment processing (**SSLCommerz**) verified server-to-server rather than trusting client redirects.
- Preserve and enhance the high-clarity Admin Operations Dashboard with real MongoDB-driven analytics, user governance (role changes & blocking), and appointment/payment oversight.
- Deliver responsive, accessible UI craft across mobile, tablet, and desktop using Next.js App Router, Tailwind CSS, and TanStack Query.

---

## 3. Available User Roles & Permissions

| Role | Portal Routes | Core Capabilities & Permissions |
| :--- | :--- | :--- |
| **Patient** (`patient`) | `/patient`, `/patient/doctors`, `/patient/doctors/[id]`, `/patient/appointments`, `/patient/payments`, `/patient/profile` | Register/sign in (email or Google OAuth), browse/search/filter doctors, inspect open slots, book appointments, pay consultation fees via SSLCommerz, view booking & payment history, cancel eligible appointments, edit personal profile. Cannot access Doctor or Admin routes. |
| **Doctor** (`doctor`) | `/doctor`, `/doctor/appointments`, `/doctor/availability`, `/doctor/profile` | Review assigned appointment queue, approve or decline requests with notes, mark approved consultations completed, manage 7-day weekly clinic hours/slot duration & fees, edit professional bio/hospital profile, view personal appointment & earnings metrics. Cannot view other doctors' appointments or Admin APIs. |
| **Admin** (`admin`) | `/dashboard`, `/doctors`, `/doctors/[id]`, `/patients`, `/admin/users`, `/admin/appointments`, `/admin/payments` | Full clinic analytics dashboard (`/dashboard`), Command Palette (`Cmd/Ctrl+K`), clinical directory CRUD (`Doctors` & `Patients`), CSV exports, user governance (promote/demote roles, block/unblock users), platform-wide appointment intervention, and SSLCommerz payment transaction monitoring. |

---

## 4. Main Features

- **Role-Based Dashboards:** Dedicated live database-driven overview dashboards for Patients, Doctors, and Admins.
- **End-to-End Appointment Booking:** Live slot discovery (`GET /api/doctors/:id/slots?date=YYYY-MM-DD`), past-slot rejection, unique double-booking lock, strict backend status transitions (`Pending`, `Payment Pending`, `Paid`, `Approved`, `Declined`, `Completed`, `Cancelled`, `Refunded`).
- **SSLCommerz Sandbox Checkout:** Secure session initiation, transaction tracking, IPN/callback validation via SSLCommerz Validation API, and payment history views.
- **Authentication & Security:** Email/password registration & login (`bcryptjs`), Google OAuth 2.0, JWT verification, server-side role & ownership enforcement, and blocked-account rejection.
- **Preserved Admin Operations Suite:** Recharts drill-down analytics (`7D`, `30D`, `90D`, `All`), Global Command Palette (`Cmd/Ctrl+K`), dual Doctor directory views (Table + Card Grid), clinical workload indicators, optimistic inline patient status switching, hover prefetching, and filtered CSV exports.

---

## 5. Technology Stack

- **Frontend Framework:** Next.js 15 (App Router, React 19, TypeScript)
- **Styling & Animation:** Tailwind CSS v3, Framer Motion, Lucide React Icons, `Plus Jakarta Sans` + `Inter`
- **Data Fetching & Client State:** TanStack Query v5 (`keepPreviousData`, optimistic updates, hover prefetching), Axios, Zustand, Zod
- **Data Visualization & Feedback:** Recharts (lazy-loaded via `next/dynamic`), Sonner Toasts
- **Backend Companion (`DoctorTrack-server-side`):** Node.js, Express, TypeScript, MongoDB + Mongoose, Zod, `bcryptjs`, `jsonwebtoken`, `helmet`, `compression`, `express-rate-limit`

---

## 6. Frontend & Backend Architecture

```mermaid
flowchart LR
  subgraph Client["DoctTrackAppoint Client (Next.js App Router)"]
    MW["middleware.ts\nRole & Auth Gate"]
    UI["Role Portals\n/patient · /doctor · /dashboard · /admin"]
    TQ["TanStack Query v5 + URL State\nPrefetch & Optimistic Updates"]
    Proxy["Same-Origin Auth Proxy\n/api/auth/{login,register,oauth-callback,logout,me}"]
  end

  subgraph Server["DoctTrackAppoint Server (Express + TypeScript)"]
    SEC["CORS, Helmet, Compression\n& Rate Limiters"]
    AUTH["authenticate + authorize\n(JWT + DB isBlocked Check)"]
    CTRL["Controllers & Zod Validation\nAuth · Doctors · Appointments · Payments · Admin · Analytics"]
  end

  subgraph DB["MongoDB + Mongoose"]
    IDX["Compound, Text &\nUnique Partial Slot Indexes"]
    AGG["$lookup, $facet &\n$unionWith Analytics Pipelines"]
  end

  MW --> UI
  UI --> TQ
  UI --> Proxy
  Proxy -- "Same-Origin Cookie + REST" --> SEC
  TQ -- "REST + Bearer JWT" --> SEC
  SEC --> AUTH --> CTRL
  CTRL --> IDX
  CTRL --> AGG
```

---

## 7. Database Structure

1. **Users (`users`):** `name`, `email` (unique), `password` (`select: false`), `role` (`patient` | `doctor` | `admin`), `isBlocked`, `authProvider` (`local` | `google`), `googleId`, `phone`, `age`, `gender`, `doctorProfileId` (ref `Doctor`).
2. **Doctors (`doctors`):** `userId` (unique sparse ref `User`), `name`, `specialization`, `hospital`, `phone`, `email` (unique), `bio`, `experienceYears`, `consultationFee`, `currency`, `isAvailable`, `availability` (`dayOfWeek`, `startTime`, `endTime`, `slotDurationMinutes`, `isActive`).
3. **Patients (`patients`):** Admin clinical roster (`name`, `age`, `gender`, `phone`, `email`, `condition`, `status`, `notes`, `doctorId` ref `Doctor`).
4. **Appointments (`appointments`):** `patientUserId` (ref `User`), `doctorId` (ref `Doctor`), `appointmentDate` (`YYYY-MM-DD`), `timeSlot` (`HH:mm`), `slotStartAt` (`Date`), `reason`, `notes`, `doctorNotes`, `consultationFee`, `currency`, `status`, `paymentStatus`, `cancelledBy`, `cancellationReason`. Enforces a **partial unique index** on `{ doctorId: 1, appointmentDate: 1, timeSlot: 1 }` for active bookings (`Pending`, `Payment Pending`, `Paid`, `Approved`).
5. **Payments (`payments`):** `appointmentId`, `patientUserId`, `doctorId`, `tranId` (unique), `valId`, `bankTranId`, `cardType`, `amount`, `currency`, `gateway` (`sslcommerz`), `status`, `verifiedAt`, `gatewayResponse`.

---

## 8. API Overview

- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PATCH /api/auth/profile`, `GET /api/auth/google`, `GET /api/auth/google/callback`
- **Doctors & Slots:** `GET /api/doctors`, `GET /api/doctors/:id`, `GET /api/doctors/:id/slots`, `POST /api/doctors`, `PATCH /api/doctors/:id`, `DELETE /api/doctors/:id`
- **Appointments:** `POST /api/appointments`, `GET /api/appointments`, `GET /api/appointments/:id`, `PATCH /api/appointments/:id/status`, `DELETE /api/appointments/:id`
- **Payments (SSLCommerz):** `POST /api/payments/initiate`, `POST|GET /api/payments/sslcommerz/success|fail|cancel`, `POST /api/payments/sslcommerz/ipn`, `POST /api/payments/verify/:tranId`, `GET /api/payments`
- **Doctor Portal:** `GET /api/doctor-portal/overview`, `PATCH /api/doctor-portal/profile`
- **Admin Governance & Analytics:** `GET /api/admin/users`, `PATCH /api/admin/users/:id/role`, `PATCH /api/admin/users/:id/block`, `GET /api/dashboard/analytics`, `GET /api/patients`, `GET /api/search`

---

## 9. Authentication & JWT Implementation

- **Email & Password Auth:** Passwords are hashed with `bcryptjs` (12 salt rounds). Self-registration (`/api/auth/register`) strictly validates input with `.strict()` Zod schemas and forces `role: 'patient'`—ignoring or rejecting client-supplied roles.
- **Google OAuth 2.0:** Initiated via `GET /api/auth/google`, verified server-side with Google's token & userinfo endpoints, signed with a server JWT, and finalized via same-origin `/api/auth/oauth-callback`.
- **RBAC & Account Status Enforcement:** Every private API route runs `authenticate` (verifies JWT signature, fetches fresh `user` from MongoDB, rejects missing/blocked accounts with `401`/`403`) followed by `authorize(...roles)`.

---

## 10. Token Storage Decision & Security Explanation

Because `DoctorTrack-client-side` (Vercel) and `DoctorTrack-server-side` (Render) deploy on **separate origins**, a pure cross-origin cookie set directly by the Express API domain cannot be read by Next.js Edge Middleware on the client domain, while pure `localStorage` alone prevents server-side route protection in `middleware.ts`.

**Selected Strategy (Hybrid Same-Origin `HttpOnly` Cookie + In-Memory Zustand Token):**
1. Login, registration, and OAuth callbacks route through Next.js same-origin Route Handlers (`/api/auth/login`, `/api/auth/register`, `/api/auth/oauth-callback`), which set an **`HttpOnly`, `SameSite=Lax`, `Secure` (in production) cookie (`dt_session`)** on the frontend origin.
2. Client-side Axios requests hydrate the in-memory **Zustand** store via `/api/auth/me` (never persisting the raw JWT to `localStorage`) and attach `Authorization: Bearer <token>` to cross-origin API calls.
3. **Security Trade-offs & Mitigations:**
   - **XSS Mitigation:** `HttpOnly` cookies cannot be read via `document.cookie`, and avoiding `localStorage` keeps tokens off persistent browser storage.
   - **CSRF Protection:** `SameSite=Lax` on the cookie paired with explicit `Bearer` headers on state-changing REST requests prevents cross-site forged mutations.
   - **Server Authority:** Even though `middleware.ts` inspects the `dt_session` payload for fast route gating/redirects, the Express API re-verifies the cryptographic signature and fetches live `role` and `isBlocked` state from MongoDB on every call.

---

## 11. Payment Gateway Integration (SSLCommerz)

1. Patient creates an appointment (`Payment Pending`, `paymentStatus: Unpaid`) or clicks **Pay Now** in `/patient/appointments`.
2. Client invokes `POST /api/payments/initiate` -> Server creates a unique `tranId` (`DTA-<timestamp>-<random>`) in MongoDB (`Payment`) and calls SSLCommerz `gwprocess/v4/api.php`.
3. After checkout on SSLCommerz's sandbox page, SSLCommerz posts `val_id` and `tran_id` to backend callbacks (`/api/payments/sslcommerz/success` & `/ipn`).
4. **Zero-Trust Verification:** Backend calls SSLCommerz's `validatorserverAPI.php` with `val_id`, `store_id`, and `store_passwd`, verifying `status` (`VALID`/`VALIDATED`), matching `amount`, and `currency === 'BDT'` atomically before marking `Payment = Paid` and `Appointment = Paid`. Duplicate callbacks are idempotent.

---

## 12. Environment Variable Configuration

Create `.env.local` in `DoctorTrack-client-side`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
API_INTERNAL_URL=http://localhost:5000
```

Create `.env` in `DoctorTrack-server-side`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/doctortrack
JWT_SECRET=replace-with-strong-random-secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:3000
SERVER_URL=http://localhost:5000

# Optional Google OAuth 2.0
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback

# Optional SSLCommerz Sandbox
SSLCOMMERZ_STORE_ID=your-sandbox-store-id
SSLCOMMERZ_STORE_PASSWD=your-sandbox-store-password
SSLCOMMERZ_IS_SANDBOX=true
```

---

## 13. Local Installation & Setup Instructions

### 1. Clone Both Repositories
```bash
git clone https://github.com/hydro1d/DoctorTrack-server-side.git
git clone https://github.com/hydro1d/DoctorTrack-client-side.git
```

### 2. Setup & Start Backend (`DoctorTrack-server-side`)
```bash
cd DoctorTrack-server-side
npm install
cp .env.example .env
# Edit .env with your MongoDB URI and secrets

npm run seed          # Seeds Admin, Doctor, Patient users + 15 doctors + 68 patients + sample bookings
npm run verify-indexes
npm run dev           # Starts API at http://localhost:5000
```

### 3. Setup & Start Frontend (`DoctorTrack-client-side`)
```bash
cd ../DoctorTrack-client-side
npm install
cp .env.example .env.local
npm run dev           # Starts portal at http://localhost:3000
```

---

## 14. Deployment Links

- **Live Frontend (Vercel):** `https://doctor-track.vercel.app/`
- **Live Backend API (Render):** `https://doctortrack-server-side.onrender.com/`
- **Frontend Repository:** `https://github.com/hydro1d/DoctorTrack-client-side`
- **Backend Repository:** `https://github.com/hydro1d/DoctorTrack-server-side`

> Configure `CLIENT_URL=https://doctor-track.vercel.app`, `SERVER_URL=https://doctortrack-server-side.onrender.com`, and `GOOGLE_CALLBACK_URL=https://doctortrack-server-side.onrender.com/api/auth/google/callback` in Render + Google Cloud Console before testing production OAuth and SSLCommerz callbacks.

---

## 15. Demo Login Credentials

Seeded locally via `npm run seed` (`DoctorTrack-server-side`):

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@doctortrack.com` | `Admin@123` |
| **Doctor** | `doctor@doctortrack.com` | `Doctor@123` |
| **Patient** | `patient@doctortrack.com` | `Patient@123` |

*(Quick demo buttons for Admin, Doctor, and Patient are provided on `/login` for evaluator testing.)*

---

## 16. Important Design Decisions

### 1. TanStack Query + URL Query State + Preserved Admin Analytics Pipeline
**DoctTrackAppoint** manages server state with **TanStack Query v5** (`keepPreviousData`, optimistic status mutations, hover prefetching) paired with URL-synced query parameters instead of Redux, eliminating manual cache normalization while ensuring filtered views survive refreshes and deep links. On the backend, preserving and extending a single `$unionWith` + `$facet` aggregation pipeline (`GET /api/dashboard/analytics`) keeps the Admin Dashboard responsive in a single database round-trip even as appointment and payment volume grows.

### 2. Database-Level Double-Booking Prevention via Partial Unique Index
Rather than relying solely on pre-insert availability checks (which can race under concurrent booking requests), `Appointment` defines a partial unique compound index `{ doctorId: 1, appointmentDate: 1, timeSlot: 1 }` conditioned on active statuses (`Pending`, `Payment Pending`, `Paid`, `Approved`). Concurrent requests for the same slot automatically fail with MongoDB duplicate key `E11000` (`409 Conflict`), while cancelled/declined slots immediately unlock for future patients.
