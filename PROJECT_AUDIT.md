# Dental Clinic Management ERP — Project Audit Report

**Repository:** `https://github.com/naveenchandar7/dental-clinic-erp`  
**Local Path:** `G:\AAHA INTERN\dental-clinic-erp`  
**Current Branch:** `feature/secure-admin-bootstrap`  
**Audit Date:** 2026-12-21  

---

## 1. Critical Database Configuration Discrepancy

> [!WARNING]
> **Action Required Before Any Database Changes:**  
> There is a discrepancy between the current working tree / `HEAD` and `stash@{0}` (`Backup before field validation update`):
> - **Current `HEAD` (`backend/pom.xml` & `application.properties`):** Configured for **MySQL** (`com.mysql:mysql-connector-j`, `jdbc:mysql://localhost:3306/dental_clinic_erp`, username `root`).
> - **`stash@{0}` (`backend/pom.xml` & `application.properties`):** Configured for **PostgreSQL** (`org.postgresql:postgresql`, `jdbc:postgresql://localhost:5432/dental_clinic_erp`, username `postgres`).
>
> Please confirm whether **PostgreSQL** (from `stash@{0}`) or **MySQL** (from `HEAD`) is the authoritative database for this project before Phase 2+ begins.

---

## 2. Existing Architecture & Technology Stack

### Architecture
- **Pattern:** Modular Monolith with Layered Architecture (`Controller` → `Service` → `Repository` → `Entity` / `DTO`).
- **Backend Package Structure (`com.clinic.backend`):** Feature-based packages (`auth`, `user`, `doctor`, `patient`, `appointment`, `treatment`, `config`, `admin`, `reception`, `service`).
- **Frontend Structure (`frontend/src`):** React SPA with `AuthContext`, `ProtectedRoute`, `DashboardLayout` (`Navbar` + `Sidebar`), role-based dashboards (`admin`, `reception`, `doctor`), and shared/admin feature pages.

### Actual Technology Stack
- **Frontend:** React `19.3.1`, Vite `8.4.0`, `react-router-dom` `7.6.2`, `lucide-react` `1.84.0`, vanilla CSS (per-page/component `.css` files), ESLint `10.15.0`.
- **Backend:** Java `21`, Spring Boot `4.1.3`, Spring Security, Spring Data JPA / Hibernate, Bean Validation (`spring-boot-starter-validation`), `jjwt` `0.12.6` (JWT access tokens + HttpOnly refresh token cookie `dentalcare_refresh`).
- **Database:** MySQL in `HEAD` / PostgreSQL in `stash@{0}` (pending user confirmation).

---

## 3. Existing Modules & Implementation Status

### Completed / Implemented Modules
1. **Authentication & Login (`auth`):**
   - JWT access token (`15m` expiry) + rotating HttpOnly refresh token (`12h` expiry).
   - `AuthController` (`/api/auth/login`, `/refresh`, `/logout`, `/setup-status`, `/setup-admin`).
   - `CustomUserDetailsService`, `JwtAuthenticationFilter`, `JwtService`, `RefreshTokenService`.
   - Frontend `Login.jsx`, `AuthContext.jsx`, `authService.js` (silent 401 refresh & retry).
2. **Admin Setup (`config/AdminBootstrap.java` & `/api/auth/setup-admin`):**
   - `AdminBootstrap` (`CommandLineRunner` gated by `app.admin-bootstrap.enabled=true` + env vars).
   - Public `/api/auth/setup-admin` endpoint that locks itself once an `ADMIN` exists.
3. **Doctor Management (`doctor`):**
   - Entity `Doctor` (1:1 with `User`), `DoctorRepository`, `DoctorService`, `DoctorController` (`/api/admin/doctors/**`).
   - Frontend `DoctorManagement.jsx` (Admin only).
4. **Patient Management (`patient`):**
   - Entity `Patient`, `PatientRepository`, `PatientService`.
   - Role-scoped controllers: `AdminPatientController` (`/api/admin/patients`), `ReceptionPatientController` (`/api/reception/patients`), `DoctorPatientController` (`/api/doctor/patients`).
   - Frontend `PatientManagement.jsx` (shared across Admin, Receptionist, Doctor).
5. **Appointment Management (`appointment`):**
   - Entity `Appointment` (ManyToOne `Patient`, ManyToOne `Doctor`, `AppointmentStatus` enum).
   - Role-scoped controllers: `AdminAppointmentController`, `ReceptionAppointmentController`, `DoctorAppointmentController`.
   - Frontend `AppointmentManagement.jsx` (shared across Admin, Receptionist, Doctor).
6. **Treatment Management (`treatment`):**
   - Entity `Treatment` (ManyToOne `Patient`, ManyToOne `Doctor`, `TreatmentStatus` enum, `amount`).
   - Role-scoped controllers: `AdminTreatmentController`, `DoctorTreatmentController`.
   - Frontend `TreatmentManagement.jsx`.

### Known Bugs / Incomplete Integrations in Existing Modules
- **Doctor Treatments Route Bug (`frontend/src/App.jsx` line 43):** For `DOCTOR`, `/doctor/treatments` renders `<ModulePage title="Treatments" />` placeholder instead of `<TreatmentManagement />`, even though `DoctorTreatmentController` exists on the backend.
- **Dashboard Home (`frontend/src/pages/DashboardHome.jsx`):** Currently displays static placeholder descriptions/cards without backend API integration.
- **Uncommitted Local Changes:** Working tree has unstaged modifications in `DashboardHome.css`, `Login.css`, `ModulePage.css`, `PatientManagement.css`, `TreatmentManagement.css`, and `TreatmentManagement.jsx`.

---

## 4. Placeholder Pages & Missing Modules

All remaining modules currently render `ModulePage.jsx` ("This module page is ready for its feature implementation.") and have **no backend entities, repositories, services, or controllers**:

| Module | Admin Route | Reception Route | Doctor Route | Backend Status |
| :--- | :--- | :--- | :--- | :--- |
| **Billing Management** | `/admin/billing` | `/reception/billing` | — | Missing |
| **Payment Management** | `/admin/payments` | `/reception/payments` | — | Missing |
| **Outstanding Management** | `/admin/outstanding` | — | — | Missing |
| **Reports & Analytics** | `/admin/reports` | — | — | Missing |
| **User Management** | `/admin/users` | — | — | Missing (only `User` entity & `UserService` exist) |
| **Audit Logs** | `/admin/audit-logs` | — | — | Missing |
| **Settings** | `/admin/settings` | — | — | Missing |
| **Doctor Follow-ups** | — | — | `/doctor/follow-ups` | Missing |

---

## 5. Database Entity Relationships

- `users` (`User`): `id`, `username` (unique), `password`, `fullName`, `role` (`ADMIN`, `RECEPTIONIST`, `DOCTOR`), `active`, `failedLoginAttempts`, `locked`, `mustChangePassword`, `createdAt`, `updatedAt`.
- `refresh_tokens` (`RefreshToken`): linked to user/username for session refresh.
- `doctors` (`Doctor`): `id`, `doctorId` (unique), `fullName`, `email` (unique), `phone`, `qualification`, `specialization`, `experience`, `registrationNumber` (unique), `joiningDate`, `status`, **`user_id` (1:1 FK → `users.id`)**.
- `patients` (`Patient`): `id`, `patientId` (unique), `fullName`, `dateOfBirth`, `gender`, `phone` (unique), `email`, `address`, `bloodGroup`, `allergies`, `medicalConditions`, `status`.
- `appointments` (`Appointment`): `id`, `appointmentId` (unique), **`patient_id` (FK → `patients.id`)**, **`doctor_id` (FK → `doctors.id`)**, `appointmentDate`, `startTime`, `endTime`, `reason`, `status`.
- `treatments` (`Treatment`): `id`, `treatmentId` (unique), **`patient_id` (FK → `patients.id`)**, **`doctor_id` (FK → `doctors.id`)**, `treatmentDate`, `procedureName`, `toothNumber`, `diagnosis`, `notes`, `amount`, `status`.

---

## 6. Role Permissions (`SecurityConfig.java`)

- **Public:** `OPTIONS /**`, `GET /api/auth/setup-status`, `POST /api/auth/login`, `/api/auth/refresh`, `/api/auth/logout`, `/api/auth/setup-admin`.
- **`/api/admin/**`:** `hasRole("ADMIN")`
- **`/api/billing/**`:** `hasAnyRole("ADMIN", "RECEPTIONIST")` (already configured in `SecurityConfig.java`, ready for Billing/Payment/Outstanding APIs)
- **`/api/reception/**`:** `hasAnyRole("ADMIN", "RECEPTIONIST")`
- **`/api/doctor/**`:** `hasRole("DOCTOR")`
- **All other requests:** `.anyRequest().denyAll()`

---

## 7. Recommended Implementation Sequence

1. **Confirm Database Configuration** (PostgreSQL from `stash@{0}` vs MySQL from `HEAD`).
2. **Phase 2:** Verify & test existing modules (Auth, Admin Setup, Doctors, Patients, Appointments, Treatments) + fix `/doctor/treatments` route in `App.jsx`.
3. **Phase 3:** Billing Management (`Bill`, `BillItem`, `/api/billing/**` + Admin/Reception UI).
4. **Phase 4:** Payment Management (`Payment`, partial/full payments, `/api/billing/**` or `/api/payments/**` + UI).
5. **Phase 5:** Outstanding Management (derived from Bills & Payments + `/admin/outstanding` UI).
6. **Phase 6:** Reports & Analytics (real DB-backed aggregations for `DashboardHome` and `/admin/reports`).
7. **Phase 7:** User Management (`/api/admin/users/**` + `/admin/users` UI).
8. **Phase 8:** Audit Logs (`AuditLog` entity, aspect/service logging + `/admin/audit-logs` UI).
9. **Phase 9:** Settings (clinic-level settings entity/API + `/admin/settings` UI).
10. **Phase 10:** Doctor Follow-ups (`FollowUp` entity, `/api/doctor/follow-ups/**` + `/doctor/follow-ups` UI).
11. **Phase 11:** End-to-end integration testing, lint, build, and PR preparation.
