# QueueLess — Multi-Sector Real-Time Queue & Appointment Platform

QueueLess is an upgraded MERN-style service platform with sector portals, organization tenancy, configurable service queues, appointments, branch/service setup, JWT authentication, and live Socket.IO queue updates. The existing QueueLess dashboard and CSS styling are retained; the sign-in screen now lets users choose a sector portal and organization slug.

## Sector demo organizations
The backend automatically creates active local demo organizations and service lists on first successful MongoDB connection:
- Education: `campus-demo` — Certificate Office, Accounts, Student Support
- Banking: `bank-demo` — Cash Counter, Account Services, Loan Consultation
- Healthcare: `hospital-demo` — OPD Registration, Doctor Consultation, Lab Services
- Government / Passport: `passport-demo` — Document Verification, Application Submission, Biometrics
- Business: `business-demo` — Customer Support, Billing, Returns & Exchange
- Salon: `salon-demo` — Haircut, Styling, Beauty Services
- Other: `other-demo` — General Enquiry, Service Desk

Customers can register under a selected sector and organization. Each user and queue ticket carries an organization ID; staff queue actions and service/branch views are scoped to the signed-in organization.

## Stack
- React + Vite + Tailwind CSS
- Node.js + Express
- MongoDB + Mongoose
- Socket.IO real-time events
- JWT + bcrypt password hashing
- Zod request validation

## Run locally (Windows)
Requires Node.js 18+ and MongoDB Community Server or MongoDB Atlas.

### Backend — first CMD window
```cmd
cd server
copy .env.example .env
npm install
npm run seed
npm run dev
```
Fill in `MONGO_URI` and a strong `JWT_SECRET` in `server/.env`.

### Frontend — second CMD window
```cmd
cd client
npm install
npm run dev
```
Open the Vite URL, normally `http://localhost:5173`.

## Demo accounts
The seed script prints local development credentials:
- Admin: `admin@queueless.local` / `QueueLessAdmin123!`
- Staff: `staff@queueless.local` / `QueueLessStaff123!`
- Student: `student@queueless.local` / `QueueLessStudent123!`

These seeded accounts are assigned to the Education demo organization (`campus-demo`). Select Education and `campus-demo` to sign in. For another sector, register a new customer account under its matching demo slug, e.g. `bank-demo` or `hospital-demo`.

## API additions
- `GET /api/sectors` — portal choices
- `GET /api/organizations?sector=banking` — active organizations
- `POST /api/organizations` — create an organization (JSON: `name`, `slug`, `sector`; optional description/contact and queue/appointment settings)
- `GET /api/branches` / `POST /api/branches` — organization branches
- `GET /api/services` / `POST /api/services` — configurable services
- `POST /api/appointments` / `GET /api/appointments` — appointment booking and listing
- Existing auth, queue join/cancel/history, staff next/skip/recall/complete/pause/resume, and admin overview endpoints remain available.

## Important production notes
This is an upgraded portfolio/dev foundation, not yet production-hardened SaaS. Organization creation is currently a public onboarding endpoint; it needs email verification, approval, abuse controls, and secure first-admin provisioning before public deployment. Add rate limiting, audit logs, proper branch-level authorization, atomic token allocation/transactions, appointment slot capacity/conflict checks, CSRF/session strategy as applicable, stronger error handling, and automated tests before real customer data. Do not use demo credentials in production.
