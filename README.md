# DentalCare ERP — Dental Clinic Management System

A full-stack Dental Clinic Management ERP built for a real-world Indian small/medium dental clinic setup (**1 Admin, 1 Receptionist, and multiple Doctors**).

---

## 1. Technology Stack

- **Frontend:** React 19, Vite 8, React Router 7, `lucide-react`, HTML, CSS, JavaScript
- **Backend:** Java 21, Spring Boot 4.1.3, Spring Security, Spring Data JPA / Hibernate, Bean Validation, JWT (`jjwt` 0.12.6)
- **Database:** MySQL (`jdbc:mysql://localhost:3306/dental_clinic_erp`, username `root`, password via `${DB_PASSWORD}`)
- **Architecture:** Modular Monolith with Layered Architecture (`Controller → Service → Repository → Entity / DTO`)
- **Git Branch:** `main` (all active work consolidated onto `main`)

---

## 2. Real-World Clinic Workflow (3 Roles)

```text
[1. RECEPTIONIST — Front Desk]
   Register Patient (family/shared phone allowed)
        │
        ▼
   Book Appointment (Select Doctor + Date + Single Appointment Time)
        │
        ▼
[2. DOCTOR — Consultation Room]
   My Appointments ──► "Complete" (1-click) OR "+ Treatment"
        │               • Views Patient Medical Alerts (Blood group, Allergies)
        │               • Records clinical details only (Procedure, Tooth No, Diagnosis, Notes)
        │               • Optionally schedules Follow-up Date & Reason
        │               • No fee entry or billing by Doctor
        ▼
[3. RECEPTIONIST — Billing & Next Visit]
   Appointments ("Completed") ──► Click "Bill"
        │               • Auto-opens Create Patient Bill with Patient pre-selected
        │               • Auto-fills Consultation Fee + Doctor's unbilled treatments
        │               • Quick-add clinic service presets (Scaling, RCT, Filling, Extraction, Crown, X-Ray)
        │               • Auto-calculates Tax (%) from Clinic Settings
        │               • Select Payment Method (Cash / UPI / Card / Bank Transfer)
        │               • 1-Click "Collect & Print Receipt" → Bill marked PAID & Receipt opens
        ▼
   Click "Next Visit" on Completed appointment if follow-up booking is needed

[4. ADMIN — Clinic Owner / Manager]
   Full access to Clinic Dashboard, Doctor Management, User Management,
   Reports & Analytics, Clinic Settings, Audit Logs, and Billing/Payments
```

---

## 3. Completed Modules & Implemented Features

1. **Authentication & Security (`auth`):**
   - JWT access tokens (`15m` expiry) + rotating HttpOnly refresh token cookie (`dentalcare_refresh`, `12h` expiry).
   - `SecurityConfig` configured with `HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)` so expired tokens trigger `401` and silent frontend token refresh.
   - Initial Admin Setup (`/api/auth/setup-status`, `/api/auth/setup-admin`, locks automatically once an `ADMIN` exists).
   - **Quick Demo Login** (`/api/auth/demo-users`, `/api/auth/demo-login`) gated by `app.demo-login.enabled=true` in `application.properties` for fast role switching during local demos.

2. **Role-Based Dashboards (`reports/DashboardController` & `DashboardHome.jsx`):**
   - Live database-backed KPIs and appointment/patient summaries scoped for `ADMIN`, `RECEPTIONIST`, and `DOCTOR`.

3. **Doctor Management (`doctor`):**
   - Create, edit, view, activate/deactivate doctors (1:1 linked `User` account), and reset passwords.
   - Duplicate **email**, **phone**, and **medical registration number** validation with inline modal error display.

4. **Patient Management (`patient`):**
   - Registration, editing, search, and `PatientProfile.jsx` history view.
   - **Duplicate/shared phone numbers allowed** so children and elderly family members can share a contact number (`PatientPhoneConstraintFixer` drops legacy `uk_patient_phone` constraint on startup).
   - **Doctor Scoping:** Doctors only see patients who have an appointment, treatment, or follow-up with them (`403` if accessing unassigned patients).

5. **Appointment Management (`appointment`):**
   - Simple single `appointmentTime` field (no Start/End time confusion), duplicate doctor/date/time and patient/date/time prevention.
   - Doctor-wise filter for Admin/Receptionist.
   - Doctor consultation actions: 1-click `Complete` or `+ Treatment` (records treatment + optional follow-up + completes appointment atomically via `POST /api/doctor/appointments/{id}/complete-consultation`).
   - Receptionist quick actions on completed visits: `Bill` (deep-links to Billing with auto-prefill) and `Next Visit`.

6. **Treatment Management (`treatment`) & Follow-ups (`followup`):**
   - Clinical treatment records (`Completed`, `Needs Next Sitting`, `Planned for Later`) and doctor-scoped follow-up tracking.
   - Doctors do not enter prices/fees; billing rates are handled at Reception.

7. **Billing, Payments & Receipts (`billing`, `payment`):**
   - **1-Step Collect & Print Receipt:** Creating a bill immediately records full payment (`CASH`, `UPI`, `CARD`, `BANK_TRANSFER`) and opens the printable receipt view (no separate Unpaid/Pay step or discount clutter in the daily flow).
   - **Quick-Add Clinic Service Presets:** One-click buttons for Consultation Fee (₹300), Scaling/Cleaning (₹1,000), Tooth Filling (₹1,200), Extraction (₹800), Root Canal/RCT (₹4,500), Crown/Cap (₹5,000), and Dental X-Ray (₹400).
   - **Auto-Tax Calculation:** Reads `defaultTaxRate` from `ClinicSettings` (`/api/billing/settings`) and auto-calculates tax with an override toggle.

8. **Administration (`user`, `audit`, `settings`, `reports`):**
   - User Management (create/edit/activate/deactivate/reset password).
   - Searchable, paginated Audit Logs.
   - Clinic Settings (clinic identity, contact details, currency, default tax rate, slot duration).
   - Reports & Analytics (date-filtered KPIs, breakdowns, payment method totals, monthly summary).

---

## 4. Known Mistakes / Current Limitations

1. **Pre-existing ESLint Errors in Untouched Files:**
   - Running repo-wide `npm run lint` reports pre-existing ESLint errors in untouched files (`AuthContext.jsx`, `DoctorManagement.jsx`, `PatientManagement.jsx`, `PatientProfile.jsx`, `TreatmentManagement.jsx`, `UserManagement.jsx`, `ClinicSettings.jsx`, etc.) and 1 `react-hooks/exhaustive-deps` warning in `BillingManagement.jsx`.
   - Modified workflow files (`AppointmentManagement.jsx`, `DashboardHome.jsx`, `Login.jsx`, `Sidebar.jsx`, `BillingManagement.jsx`, `authService.js`) have 0 ESLint errors and `npm run build` succeeds.
2. **Backend Tests Not Executed Against Live DB:**
   - Backend compilation (`.\mvnw.cmd clean test-compile`) passes (97 source files), but full `.\mvnw.cmd test` requires a live MySQL instance with `DB_PASSWORD` and `JWT_SECRET` set and was not executed in this workspace session.
3. **Demo Login Flag Enabled by Default:**
   - `app.demo-login.enabled=true` is enabled in `backend/src/main/resources/application.properties` for local demo convenience. It **must** be set to `false` before any production deployment.
4. **Legacy Outstanding Route:**
   - `Outstanding Payments` was removed from the Admin sidebar to match a cash-and-carry clinic workflow, though the `OutstandingManagement.jsx` component and `/admin/outstanding` route still exist in the codebase.
5. **Hardcoded Service Presets in Frontend:**
   - Dental service presets (`Consultation Fee`, `Root Canal`, etc.) are currently defined as constants in `BillingManagement.jsx` rather than a database-backed Service Catalog table.

---

## 5. Planned Next Steps (Roadmap)

1. **Database-Backed Service / Procedure Price Catalog:** Allow Admin to add/edit standard procedure prices in Settings instead of hardcoded frontend presets.
2. **Interactive Odontogram (32-Tooth Chart):** Visual clickable tooth chart in `PatientProfile.jsx` and Consultation modal.
3. **Digital Prescriptions (Rx) + Print:** Medicine, dosage, duration, and printable prescription slip for doctors.
4. **Appointment Calendar & Slot Availability View:** Visual time-slot grid per doctor based on `appointmentSlotMinutes` in Clinic Settings.
5. **Code Cleanup:** Fix pre-existing ESLint warnings/errors across remaining pages and add automated integration tests.

---

## 6. Local Setup & Run Commands

### Prerequisites
- Java 21
- Node.js 18+ and npm
- MySQL running on `localhost:3306` with database `dental_clinic_erp` and user `root`

### 1. Backend
```powershell
$env:DB_PASSWORD="your_mysql_password"
$env:JWT_SECRET="your-256-bit-or-longer-jwt-secret"
cd backend
.\mvnw.cmd spring-boot:run
```

### 2. Frontend
```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.
