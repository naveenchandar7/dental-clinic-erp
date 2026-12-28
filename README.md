# Dental Clinic Management ERP

A full-stack Dental Clinic Management ERP developed as part of the AAHA Solution Software Developer Internship.

## Technology Stack

- **Frontend:** React 19, Vite 8, React Router 7, lucide-react, HTML, CSS, JavaScript
- **Backend:** Java 21, Spring Boot 4.1.3, Spring Security, Spring Data JPA / Hibernate, Bean Validation, JWT (jjwt)
- **Database:** PostgreSQL (`dental_clinic_erp`)
- **Architecture:** Modular Monolith with Layered Architecture (`Controller → Service → Repository → Entity / DTO`)

## Implemented Modules

- **Authentication & Security:** JWT access tokens, rotating HttpOnly refresh token cookie, initial Admin setup/bootstrap, role-based access control (`ADMIN`, `RECEPTIONIST`, `DOCTOR`)
- **Role-Based Dashboards:** Live PostgreSQL-backed KPIs and appointment/patient summaries for Admin, Receptionist, and Doctor
- **Doctor Management:** Add, edit, activate/deactivate doctors (inactive doctors cannot be assigned to new appointments)
- **Patient Management:** Registration, editing, search/filters, duplicate phone validation, field-level validation
- **Appointment Management:** Simple single **Appointment Time** field (no Start/End Time), duplicate doctor/date/time prevention, rescheduling, statuses (`SCHEDULED`, `COMPLETED`, `CANCELLED`, `NO_SHOW`)
- **Treatment Management:** Linked to patient and doctor records (Admin & Doctor access)
- **Billing & Invoices:** Create/edit/cancel bills, itemized charges linked to optional treatments, subtotal/discount/tax/total calculations (`ADMIN`, `RECEPTIONIST`)
- **Payment Management:** Full and partial payments (`CASH`, `UPI`, `CARD`, `BANK_TRANSFER`), balance validation, printable receipt view (`ADMIN`, `RECEPTIONIST`)
- **Outstanding Management:** Live bill-wise and patient-wise balances derived from bills and payments (`ADMIN`)
- **Reports & Analytics:** Date-filtered clinic KPIs, appointment/treatment breakdowns, payment method totals, monthly summary (`ADMIN`)
- **User Management:** Create/edit users, activate/deactivate, password resets (`ADMIN`)
- **Audit Logs:** Searchable, filterable, paginated activity logs with actual authenticated actors (`ADMIN`)
- **Clinic Settings:** Clinic identity, contact details, currency, tax rate, and slot preferences (`ADMIN`)
- **Doctor Follow-ups:** Upcoming, overdue, and completed patient follow-ups scoped to each doctor (`DOCTOR`)

## Role-Based Access

| Prefix | Allowed Roles |
| :--- | :--- |
| `/api/auth/**` | Public auth endpoints (`setup-status`, `setup-admin`, `login`, `refresh`, `logout`) |
| `/api/admin/**` | `ADMIN` |
| `/api/billing/**` | `ADMIN`, `RECEPTIONIST` |
| `/api/reception/**` | `ADMIN`, `RECEPTIONIST` |
| `/api/doctor/**` | `DOCTOR` |

## Local Setup & Execution

### Prerequisites
- Java 21
- Node.js 18+ and npm
- PostgreSQL running on `localhost:5432` with database `dental_clinic_erp` and user `postgres`

### 1. Backend
Set the required environment variables (do not hardcode secrets):

```powershell
$env:DB_PASSWORD="your_postgres_password"
$env:JWT_SECRET="your-256-bit-or-longer-jwt-secret"
```

Run the Spring Boot server:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

### 2. Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. On first launch with no admin user in the database, use the initial Admin Setup screen to create the first administrator account.

## Verification Commands

```powershell
# Backend compile
cd backend
.\mvnw.cmd clean test-compile

# Backend tests (requires PostgreSQL + DB_PASSWORD + JWT_SECRET)
.\mvnw.cmd test

# Frontend lint and production build
cd frontend
npm run lint
npm run build
```

## Developer

Developed as part of the AAHA Solution Software Developer Internship.
