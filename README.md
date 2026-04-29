# Appointment Booking

## Setup

1. Go to [supabase.com](https://supabase.com), sign in, and create a new project
2. Once the project is ready, go to **SQL Editor** and run the contents of `schema.sql`
3. Place the `.env` file you received into the root of this project
4. Install dependencies:
```bash
   npm install
```
5. Seed the database (creates all users, slots, and a sample appointment):
```bash
   npm run seed
```
6. Start the dev server:
```bash
   npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Test Credentials

| Role      | Email               | Password   |
|-----------|---------------------|------------|
| Doctor 1  | doctor1@test.com    | doctor123  |
| Doctor 2  | doctor2@test.com    | doctor123  |
| Doctor 3  | doctor3@test.com    | doctor123  |
| Patient 1 | patient1@test.com   | patient123 |
| Patient 2 | patient2@test.com   | patient123 |
| Patient 3 | patient3@test.com   | patient123 |
| Admin     | admin@test.com      | admin123   |

## Core Changes

### API Routes (`/api/appointments/`)

- **`POST /api/appointments/book`** — Books a slot for a patient against a selected doctor. Enforces that a patient cannot book an already-taken slot, and cannot hold two active appointments with the same doctor simultaneously.
- **`POST /api/appointments/cancel`** — Handles cancellation with role-aware rules. Patients are blocked from cancelling within 1 hour of the appointment or if it is already done/cancelled. Doctors can bypass the time restriction and cancel the appointment any time they need.

### Admin Module (`/admin/`)

- **Login page** — Separate login interface for the system admin using the seeded admin credentials.
- **Dashboard** — Displays a summary row (total appointments, doctors, patients, available slots) and four sections — **Appointments**, **Patients**, **Doctors**, and **Available Slots** — covering all records across the system.

### Tests (`/tests/`)

- **4 Unit Tests** — Independently validate: duplicate slot booking, cancelling a done/cancelled appointment, the 1-hour patient cancellation window (with doctor exception), and duplicate active appointments with the same doctor.
- **2 Integration Tests** — End-to-end flows with auth and database: booking a slot (verifies appointment creation in DB) and cancelling an appointment (verifies status update in DB).

### Race Condition Handling

Concurrent booking requests targeting the same slot are handled safely at the database level — only one succeeds and the other receives a clear conflict error. This was not part of the original spec but prevents double-booking under real-world load.