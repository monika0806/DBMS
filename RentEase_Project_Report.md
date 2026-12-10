# PROJECT REPORT
## ON
# RENTEASE – FULL-STACK RENTAL PROPERTY MANAGEMENT SYSTEM

> Submitted in partial fulfilment of the requirements for the award of  
> **[DEGREE / PROGRAMME NAME]**

| Field | Details |
|---|---|
| **Submitted by** | `[STUDENT NAME]` |
| **USN / Roll Number** | `[USN / ROLL NUMBER]` |
| **Year / Semester** | `[YEAR / SEMESTER]` |
| **Project Guide** | `[GUIDE NAME & DESIGNATION]` |
| **Academic Year** | `2026–2027` |

**[CITY]**  
**December, 2026**

---

## CERTIFICATE

This is to certify that the project work entitled **“RentEase – Full-Stack Rental Property Management System”** is a bonafide work carried out by **[STUDENT NAME]**, bearing USN/Roll Number **[NUMBER]**, a student of **[DEPARTMENT]**, **[COLLEGE NAME]**, during the academic year **2026–2027**, under my guidance and supervision. The work is submitted in partial fulfilment of the academic requirements for **[DEGREE / PROGRAMME]**.

| Project Guide | Head of Department |
|---|---|
| Name: `[GUIDE NAME]` | Name: `[HOD NAME]` |
| Signature: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_ | Signature: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_ |
| Date: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_ | Date: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_ |

---

## DECLARATION

I hereby declare that the project work entitled **“RentEase – Full-Stack Rental Property Management System”** is my original work carried out under the guidance of **[GUIDE NAME]**. This work has not been submitted elsewhere for any other degree, diploma, or academic award. All sources of information used have been acknowledged in this report.

Place: `[PLACE]` &nbsp;&nbsp;&nbsp;&nbsp; Date: `[DATE]`  
Signature: `[STUDENT NAME]`

---

## ABSTRACT

Small-scale residential landlords frequently rely on paper notebooks and disconnected spreadsheets to track properties, rental units, tenant leases, and monthly rent payments. These manual workflows lead to missed rent collections, duplicate billing errors, difficulty identifying vacant units, and accidental double-booking of apartments. **RentEase** is a full-stack Rental Property Management System engineered as a Database Management System (DBMS) project to demonstrate relational database design, Third Normal Form (3NF) normalization, referential integrity, ACID transactions, SQL views, subqueries, and window functions through a live web application. Built using React.js (Vite), Tailwind CSS, and Recharts on the frontend, Python Flask REST APIs with JWT/bcrypt authentication in the middle tier, and MySQL 8+ (`rental_management`) on the backend, the core domain strictly maintains four normalized tables: `Property`, `Unit`, `Tenant`, and `RentPayment`. Every operation—from transactional tenant move-in/move-out and automated overdue flagging to a dedicated SQL Lab executing 10 mandatory queries plus a `RANK()` income leaderboard—interacts directly with MySQL. End-to-end verification across 16 test scenarios confirmed 100% pass rates, validating RentEase as a reliable, educational, and practical rental management platform.

---

## TABLE OF CONTENTS

1. Introduction
2. Problem Statement, Objectives and Scope
3. Literature Review / Existing System
4. Methodology and System Design
5. Implementation
6. Testing and Results
7. Conclusion and Future Scope
8. References

---

## 1. INTRODUCTION

Efficient residential property management requires accurate coordination across physical assets (buildings and rental units), resident lifecycles (tenant registration, unit allocation, and move-out), and recurring financial ledgers (monthly rent billing, collections, and overdue tracking). When managed informally through handwritten ledgers or static spreadsheets, landlords lack automated constraint enforcement and real-time visibility across properties.

**RentEase** (*“Manage Properties. Track Rent. Simplify Living.”*) addresses this gap through a centralized three-tier web application powered by a relational MySQL database named `rental_management`. Beyond day-to-day property administration and a self-service Tenant Portal for viewing leases and downloading rent receipts, the system incorporates an interactive **SQL Lab** page tailored for academic DBMS evaluation. Instructors and students can inspect the 3NF schema and execute parameterized SQL queries—covering multi-table `JOIN`s, `GROUP BY` with `HAVING`, scalar and correlated `NOT EXISTS` subqueries, persistent SQL views (`vw_vacant_units`), ACID transactions, and the `RANK()` window function—directly against live database records.

---

## 2. PROBLEM STATEMENT, OBJECTIVES AND SCOPE

### 2.1 Problem Statement
Small landlords often track properties, tenants, rental units, and monthly rent payments using manual notebooks and spreadsheets. This unstructured approach results in missed or unrecorded rent payments, inaccurate historical records, difficulty identifying vacant units across multiple locations, duplicate monthly entries, and the risk of assigning multiple tenants to the same rental unit simultaneously.

### 2.2 Objectives
- **Relational 3NF Schema:** Design and implement the MySQL `rental_management` database using four strictly normalized core tables (`Property`, `Unit`, `Tenant`, `RentPayment`) with primary keys, foreign keys, `UNIQUE` constraints, and `CHECK` rules.
- **Transactional Integrity:** Enforce atomic move-in and move-out workflows via MySQL transactions so unit occupancy status transitions automatically between `Vacant` and `Occupied` without losing payment history.
- **Automated Billing & Reporting:** Generate missing monthly rent bills for active tenants, flag unpaid dues as `Late` after a configurable due day (default 5th), and deliver real-time KPI dashboards, vacancy reports (`vw_vacant_units`), income rankings (`RANK()`), and overdue trackers.
- **Role-Based Web Portals:** Provide a full-featured Landlord Administration dashboard and a restricted Tenant Portal secured via JWT and bcrypt, keeping authentication credentials isolated from the four core rental tables.
- **DBMS Demonstration (SQL Lab):** Expose all 10 mandatory SQL queries and the bonus `RANK()` window query through a safe, parameterized SQL Lab interface for academic evaluation.

### 2.3 Scope
The application targets residential landlords managing multi-city apartment portfolios and their active tenants. It supports full CRUD operations for properties and units, tenant registration and move-out, monthly rent recording, CSV exports, printable receipts, and light/dark UI themes across macOS, Windows, and Linux. Online payment gateways are excluded for academic demonstration, and the core domain is restricted to four tables—with documented trade-offs regarding post-move-out property attribution and `Late`-to-`Paid` status updates.

---

## 3. LITERATURE REVIEW / EXISTING SYSTEM

Traditional rental tracking relies on physical rent registers or spreadsheet applications such as Microsoft Excel and Google Sheets. While spreadsheets provide basic tabular storage and arithmetic formulas, they lack declarative referential integrity, cannot prevent conflicting concurrent edits or duplicate `(tenant, month)` rows at the storage layer, and provide no native role-based isolation for tenants to view their own receipts (Silberschatz et al., 2020).

Commercial property management suites (such as Buildium or AppFolio) offer enterprise accounting and automated payment clearing, but operate as closed black-box SaaS products that obscure underlying relational schemas, SQL views, and query execution—making them unsuitable for DBMS engineering coursework. RentEase bridges both needs by combining an intuitive modern web interface with transparent, textbook-aligned relational SQL operations grounded in MySQL 8.0+ standards (Elmasri & Navathe, 2016; Oracle MySQL Documentation, 2024).

---

## 4. METHODOLOGY AND SYSTEM DESIGN

### 4.1 Proposed Methodology
An iterative software engineering and database-first methodology was followed across five structured phases:
1. Entity-Relationship modeling and normalization up to Third Normal Form (3NF).
2. MySQL DDL schema creation, persistent view definition (`vw_vacant_units`), and multi-city seed generation.
3. Modular Flask REST API development using raw parameterized SQL and ACID transaction control.
4. Responsive React + Tailwind CSS frontend development with Recharts analytics.
5. End-to-end automated integration testing against live MySQL.

### 4.2 System Architecture / Block Diagram

```text
+-----------------------------------+       HTTP / JSON + JWT        +-----------------------------------+
|      1. Presentation Tier         | -----------------------------> |      2. Application Tier          |
| React 19 + Vite + Tailwind CSS 4  |                                | Python 3.12 + Flask 3.1 REST API  |
| Recharts + Axios + React Router   | <----------------------------- | Auth Middleware + ACID Handlers   |
+-----------------------------------+                                +-----------------------------------+
                                                                                       |
                                                                      MySQL Connector  | (Parameterized SQL)
                                                                                       v
                                                                     +-----------------------------------+
                                                                     |      3. Data Tier (MySQL)         |
                                                                     | Database: rental_management       |
                                                                     | Property, Unit, Tenant,           |
                                                                     | RentPayment, vw_vacant_units,     |
                                                                     | app_users, app_settings           |
                                                                     +-----------------------------------+
```

### 4.3 Working Principle
Users authenticate via `POST /api/auth/login` using credentials stored in `app_users` (bcrypt-hashed passwords) and receive a signed HS256 JWT token containing their `role` and optional `tenant_id`. The React frontend attaches this token via an Axios request interceptor to every API call. Flask middleware decorators (`@landlord_required` and `@tenant_or_landlord_required`) validate permissions before acquiring a pooled MySQL connection, running raw parameterized SQL queries, committing or rolling back transactions, and returning serialized JSON responses.

### 4.4 Tools, Materials and Resources

| Item / Resource | Purpose / Specification |
|---|---|
| **React.js 19 + Vite 6** | Single-page frontend UI, routing (React Router 7), and production bundler |
| **Tailwind CSS 4** | Responsive utility styling, deep-navy sidebar, emerald theme, Light/Dark mode |
| **Recharts 2 + Lucide Icons** | Interactive dashboard line, donut, and bar charts; modern vector iconography |
| **Python 3.12 + Flask 3.1** | Modular REST API backend (39 endpoints across 8 Flask blueprints) + Flask-CORS |
| **MySQL Connector 9.2** | Connection pooling, parameterized raw SQL execution, and ACID transactions |
| **PyJWT 2.10 + bcrypt 4.3** | Stateless JWT session tokens and salted password hashing |
| **MySQL Server 8.0+ / 9.x** | Relational database `rental_management` with InnoDB FK/CHECK constraints & views |
| **OS Compatibility** | Cross-platform support tested on macOS, compatible with Windows and Linux |

---

## 5. IMPLEMENTATION

The database schema defines exactly four core rental tables (`Property`, `Unit`, `Tenant`, `RentPayment`) alongside two isolated support tables (`app_users` for authentication and `app_settings` for configurable monthly rent due dates and landlord contact details).

- **Constraints Enforced:** `CHECK (monthly_rent > 0)` on `Unit`, `CHECK (amount > 0)` on `RentPayment`, `UNIQUE (phone)` and nullable `UNIQUE (unit_id)` on `Tenant`, `UNIQUE (tenant_id, pay_month)` on `RentPayment`, and `ON DELETE RESTRICT` across foreign keys.
- **SQL View & Queries Implemented:** `vw_vacant_units` plus all 10 mandatory queries (`WHERE`/`AND`/`ORDER BY`, `SUM`/`GROUP BY`, `HAVING`, multi-table `INNER JOIN`, `LEFT JOIN`/`IS NULL`, `WHERE IN` + auto-generation, `AVG()` subquery, `NOT EXISTS` correlated subquery, transactional `UPDATE`, view query) and Bonus `RANK() OVER (...)`.

---

## 6. TESTING AND RESULTS

### 6.1 Testing Procedure
The database was populated with 9 properties across Bengaluru, Mysuru, Mangaluru, and Tumakuru, 46 rental units across all six unit types, 28 tenants (26 active and 2 moved-out), and 134 monthly rent payment records spanning five months. An automated end-to-end test suite (`test_api_e2e.py`) was executed via Flask's `test_client()` directly against live MySQL alongside a production Vite build (`npm run build`).

### 6.2 Results

| Test / Parameter | Expected Result | Observed Result | Status |
|---|---|---|---|
| T1: Property creation | `201 Created` in `Property` | Created `property_id=10` in MySQL | Pass |
| T2: Unit creation (valid rent) | `201 Created` linked to `Property` | Created 2BHK unit (₹19,000) | Pass |
| T3: Negative rent rejection | `400 Bad Request` (`CHECK > 0`) | Rejected `monthly_rent = -5000` | Pass |
| T4 & T7: Tenant registration | `201 Created` + `Unit` → `Occupied` | Registered tenant & updated `Unit` | Pass |
| T5: Duplicate phone rejection | `409 Conflict` (`uq_tenant_phone`) | Rejected duplicate phone `9900011223` | Pass |
| T6: Occupied unit assignment | `409 Conflict` before insert | Blocked double unit assignment | Pass |
| T8: Record monthly payment | `201 Created` in `RentPayment` | Recorded Paid rent (₹19,000) | Pass |
| T9: Duplicate monthly payment | `409 Conflict` (`uq_tenant_pay_month`) | Rejected duplicate tenant+month | Pass |
| T10: Overdue report generation | Auto-bill & return `Pending`/`Late` | Returned 26 `Pending`/`Late` records | Pass |
| T11: Tenant move-out | `unit_id=NULL`, `Unit=Vacant`, history kept | Unit freed; 1 payment retained | Pass |
| T12: Vacancy view retrieval | Query `vw_vacant_units` directly | Returned 16 vacant units incl. freed | Pass |
| T13: Monthly income report | Sum `Paid` payments per property | Computed monthly collected totals | Pass |
| T14: Property `RANK()` ranking | Include ₹0 income properties | Ranked 10 properties incl. ₹0 | Pass |
| T15: Auth & role isolation | `401` unauth; `403` cross-tenant/admin | Blocked unauth & cross-tenant access | Pass |
| T16: SQL Lab (11 queries) | All 11 queries + `ROLLBACK` succeed | All 11 passed + rollback verified | Pass |

### 6.3 Discussion
All functional, relational, and security objectives were achieved. Automated tests confirmed that database-level constraints (`CHECK`, `UNIQUE`, `FOREIGN KEY`) work seamlessly alongside Flask's transaction blocks. Two architectural observations inherent to the strict 4-table specification were noted: (1) setting `Tenant.unit_id` to `NULL` upon move-out preserves all `RentPayment` rows for tenant history, though property-level joins no longer link moved-out tenants to their former buildings; and (2) updating a `Late` payment row to `Paid` overwrites its status enum unless an audit column is introduced.

---

## 7. CONCLUSION AND FUTURE SCOPE

### 7.1 Conclusion
RentEase successfully demonstrates how a well-normalized relational database (MySQL 8+) combined with a transactional Python Flask backend and a modern React + Tailwind CSS interface solves real-world rental management challenges. All 10 mandatory SQL queries, the `vw_vacant_units` view, and the `RANK()` window function are operational across both production UI workflows and the dedicated SQL Lab, with all 16 verification scenarios passing cleanly.

### 7.2 Future Scope
- **Historical Lease Table:** Introduce a `LeaseHistory(lease_id, tenant_id, unit_id, start_date, end_date)` table to attribute moved-out tenant payments back to historical properties.
- **Late-Payment Audit Trail:** Add `paid_date` and `was_late` columns on `RentPayment` so settling late dues preserves historical delinquency metrics.
- **Automated Notifications & Payments:** Integrate scheduled email/WhatsApp due reminders and UPI/Razorpay payment webhooks for automated receipt reconciliation.

---

## 8. REFERENCES

1. A. Silberschatz, H. F. Korth, and S. Sudarshan, *Database System Concepts*, 7th ed. McGraw-Hill Education, 2020.
2. R. Elmasri and S. B. Navathe, *Fundamentals of Database Systems*, 7th ed. Pearson, 2016.
3. Oracle Corporation, *MySQL 8.0 Reference Manual — Views, Window Functions, and InnoDB Foreign Keys*, 2024.
4. Pallets Projects, *Flask Documentation (3.1.x) & REST API Patterns*, 2024.
5. Meta Open Source & Vite Contributors, *React.js and Tailwind CSS Documentation*, 2025.
