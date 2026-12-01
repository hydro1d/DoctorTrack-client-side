# DoctorTrack — Client Portal (`DoctorTrack-client-side`)

> Companion Backend Repository: [DoctorTrack-server-side](https://github.com/hydro1d/DoctorTrack-server-side)

## Description

**DoctorTrack** is a calm, human-centric healthcare administration portal designed for outpatient clinics and medical operations teams to manage physicians, track patient caseloads, and monitor clinic-wide analytics in real time. Built with Next.js App Router, TypeScript, Tailwind CSS, TanStack Query, Framer Motion, and Recharts, it pairs an airy SimplePractice-inspired interface with a `Cmd/Ctrl+K` Command Palette, interactive chart drill-downs, optimistic inline status updates, hover prefetching, CSV export, and end-to-end JWT route protection across separate client and server deployments.

---

## Setup Guide

### Prerequisites
- **Node.js** `v20+` and **npm** `v10+`
- **MongoDB** `v6.0+` (local instance or MongoDB Atlas connection string)

### 1. Clone Both Repositories
```bash
git clone https://github.com/hydro1d/DoctorTrack-server-side.git
git clone https://github.com/hydro1d/DoctorTrack-client-side.git
```

### 2. Configure & Start the Backend (`DoctorTrack-server-side`)
```bash
cd DoctorTrack-server-side
npm install
cp .env.example .env
# Update MONGODB_URI, JWT_SECRET, and CLIENT_URL=http://localhost:3000 in .env

# Seed demo admin, 15 physicians, and 68 patients across the last 90 days
npm run seed

# Optional: Verify MongoDB IXSCAN index usage via .explain('executionStats')
npm run verify-indexes

# Start the Express API server on http://localhost:5000
npm run dev
```

### 3. Configure & Start the Frontend (`DoctorTrack-client-side`)
```bash
cd ../DoctorTrack-client-side
npm install
cp .env.example .env.local
# Ensure NEXT_PUBLIC_API_URL=http://localhost:5000 and API_INTERNAL_URL=http://localhost:5000

# Start the Next.js App Router portal on http://localhost:3000
npm run dev
```

### Demo Credentials
- **Portal URL:** `http://localhost:3000/login`
- **Email:** `admin@doctortrack.com`
- **Password:** `Admin@123`
*(A one-click **Fill Demo Admin Credentials** button is also available on the login screen.)*

---

## Key Capabilities
- **Global Command Palette (`Cmd/Ctrl + K`):** Keyboard-navigable search across doctors and patients (`GET /api/search`), instant route jumps, and quick `+ Add Doctor` / `+ Add Patient` drawers.
- **Interactive Dashboard Drill-Down & Activity Pulse (`/dashboard`):** Click any physician workload bar to open `/doctors/[id]`, click any condition slice or status pill to filter `/patients`, and inspect live **Clinical Insights** + **Recent Clinical Activity**.
- **Optimistic Inline Patient Status Switcher:** Click `Active`, `Follow-up`, or `Recovered` pills in `/patients` or `/doctors/[id]` for instant UI feedback with automatic TanStack Query rollback on error.
- **Doctor Workload & Dual Views (`/doctors`):** Toggle between Table View and SimplePractice-style Card Grid View (`localStorage`-persisted), inspect clinical load bars (`Light Load`, `Balanced`, `High Capacity`), dismiss active filter chips, and safely delete physicians via **patient reassignment** or explicit **cascade deletion**.
- **Zero-Latency Prefetching & CSV Export:** Hover-prefetching on doctor rows/links, next-page pagination prefetching, `next/dynamic` lazy-loaded Recharts bundles, and one-click filtered CSV export.

---

## System Architecture

```mermaid
flowchart LR
  subgraph Client["DoctorTrack-client-side (Next.js App Router)"]
    MW["middleware.ts\nRoute Protection"]
    UI["App Shell, Cmd+K Palette\n& Dynamic Recharts Views"]
    TQ["TanStack Query v5 + URL State\nOptimistic Updates & Prefetching"]
    Proxy["Next.js Auth Proxy\n/api/auth/{login,logout,me}"]
  end

  subgraph Server["DoctorTrack-server-side (Express + TypeScript)"]
    CORS["CORS, Helmet, Compression\n& Rate Limiting"]
    AuthMW["JWT Auth Middleware\n+ Zod Validation"]
    Ctrl["Controllers\nAuth / Doctors / Patients / Search / Analytics"]
  end

  subgraph DB["MongoDB"]
    Idx["Compound & Text Indexes"]
    Agg["$unionWith + $facet\nAggregation Pipelines"]
  end

  MW --> UI
  UI --> TQ
  UI --> Proxy
  Proxy -- "POST /api/auth/login" --> CORS
  TQ -- "REST + Bearer JWT" --> CORS
  CORS --> AuthMW --> Ctrl
  Ctrl --> Idx
  Ctrl --> Agg
```

---

## Technical Decisions

### 1. Why TanStack Query + URL Query State over Redux
DoctorTrack's primary state is **asynchronous server state** (paginated doctor rosters, filtered patient directories, global search autocomplete, and time-windowed analytics), not complex local client state. By pairing **TanStack Query v5** with `placeholderData: keepPreviousData`, optimistic `onMutate` status updates with rollback, and hover/next-page prefetching, directory interactions feel instantaneous without Redux normalization boilerplate. Syncing filters (`search`, `specialization`, `hospital`, `condition`, `status`, `doctorId`, `startDate`, `endDate`, `page`, `limit`) into **URL query parameters** keeps views bookmarkable and resilient across reloads, while **Zustand** stays minimal for the in-memory auth session.

### 2. Why MongoDB Compound Indexing & Aggregation Pipelines
Directory queries and clinic analytics degrade if patient counts trigger N+1 queries. On the backend, `GET /api/doctors` uses a single MongoDB aggregation pipeline with `$lookup` + `$facet` to compute live `patientCount` values, sort, paginate, and compute `total` in one round-trip, backed by compound indexes (`{ specialization: 1, createdAt: -1 }`, `{ doctorId: 1, createdAt: -1 }`, `{ condition: 1, createdAt: -1 }`). Similarly, `GET /api/dashboard/analytics` consolidates KPIs, 30-day deltas, daily timelines, ranked workloads, condition breakdowns, and recent clinical activity into a **single `$unionWith` + `$facet` aggregation pipeline**.

### Performance & UX Highlights
- **Verified Index Scans (`IXSCAN`):** Running `npm run verify-indexes` executes `.explain('executionStats')` across specialization, condition, doctor caseload, date-range, and text queries—confirming `IXSCAN` / `TEXT_OR` winning plans (single-digit ms execution) instead of full collection scans (`COLLSCAN`).
- **Dynamic Chart Code-Splitting:** Heavy Recharts modules (`TimelineChart`, `WorkloadChart`, `ConditionChart`) load via `next/dynamic` (`ssr: false`) with exact-height skeleton placeholders to keep initial route hydration fast.
- **Perceived Zero Latency:** `onMouseEnter`/`onFocus` query prefetching on doctor links + automatic `page + 1` prefetching + optimistic inline status mutations eliminate spinner waits during day-to-day clinic workflows.

---

## Visual Evidence

> Replace the placeholders below with captured screenshots before final submission.

### Desktop Views
| View | Preview |
| :--- | :--- |
| **Login Portal (Split Screen)** | `![Desktop Login View](./docs/screenshots/desktop-login.png)` |
| **Admin Dashboard & Drill-Down Analytics** | `![Desktop Dashboard View](./docs/screenshots/desktop-dashboard.png)` |
| **Global Command Palette (`Cmd/Ctrl+K`)** | `![Command Palette View](./docs/screenshots/desktop-command-palette.png)` |
| **Doctors Directory (Table & Card Grid)** | `![Desktop Doctors View](./docs/screenshots/desktop-doctors.png)` |
| **Doctor Detail & Assigned Patients** | `![Desktop Doctor Detail View](./docs/screenshots/desktop-doctor-detail.png)` |
| **Patients Directory & Optimistic Status** | `![Desktop Patients View](./docs/screenshots/desktop-patients.png)` |

### Mobile Views (Responsive Drawer & Stacked Cards)
| View | Preview |
| :--- | :--- |
| **Mobile Dashboard & Drawer Navigation** | `![Mobile Dashboard View](./docs/screenshots/mobile-dashboard.png)` |
| **Mobile Doctors Stacked Cards** | `![Mobile Doctors View](./docs/screenshots/mobile-doctors.png)` |
| **Mobile Patients Stacked Cards** | `![Mobile Patients View](./docs/screenshots/mobile-patients.png)` |
