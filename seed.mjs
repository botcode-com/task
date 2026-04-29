import { createClient } from "@supabase/supabase-js";
import bcrypt from "bcryptjs";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const doctors = [
  { email: "doctor1@test.com", password: "doctor123", name: "Doctor 1", specialty: "General" },
  { email: "doctor2@test.com", password: "doctor123", name: "Doctor 2", specialty: "Cardiology" },
  { email: "doctor3@test.com", password: "doctor123", name: "Doctor 3", specialty: "Dermatology" },
];

const patients = [
  { email: "patient1@test.com", password: "patient123", name: "Patient 1" },
  { email: "patient2@test.com", password: "patient123", name: "Patient 2" },
  { email: "patient3@test.com", password: "patient123", name: "Patient 3" },
];

const admins = [
  { email: "admin@test.com", password: "admin123" },
];

const doctorIds = {};
const patientIds = {};

for (const doctor of doctors) {
  const { data, error } = await supabase.auth.admin.createUser({
    email: doctor.email,
    password: doctor.password,
    email_confirm: true,
  });
  
  let userId;
  if (error) {
    if (error.message.includes("already been registered")) {
      // User already exists, fetch their ID
      const { data: { users }, error: listError } = await supabase.auth.admin.listUsers();
      const existingUser = users?.find(u => u.email === doctor.email);
      if (existingUser) {
        userId = existingUser.id;
        console.log("found existing user", doctor.email);
      } else {
        console.error("could not find existing user", doctor.email, error.message);
        continue;
      }
    } else {
      console.error("create user", doctor.email, error.message);
      continue;
    }
  } else {
    userId = data.user.id;
  }

  doctorIds[doctor.email] = userId;

  const { error: e } = await supabase.from("doctors").insert({
    id: userId,
    name: doctor.name,
    email: doctor.email,
    specialty: doctor.specialty,
  }).select();
  if (e) {
    if (e.message.includes("duplicate")) {
      console.log("doctor already exists", doctor.email);
    } else {
      console.error("insert doctor", doctor.email, e.message);
    }
  } else {
    console.log("created", doctor.email);
  }
}

for (const patient of patients) {
  const { data, error } = await supabase.auth.admin.createUser({
    email: patient.email,
    password: patient.password,
    email_confirm: true,
  });
  
  let userId;
  if (error) {
    if (error.message.includes("already been registered")) {
      // User already exists, fetch their ID
      const { data: { users }, error: listError } = await supabase.auth.admin.listUsers();
      const existingUser = users?.find(u => u.email === patient.email);
      if (existingUser) {
        userId = existingUser.id;
        console.log("found existing user", patient.email);
      } else {
        console.error("could not find existing user", patient.email, error.message);
        continue;
      }
    } else {
      console.error("create user", patient.email, error.message);
      continue;
    }
  } else {
    userId = data.user.id;
  }

  patientIds[patient.email] = userId;

  const { error: e } = await supabase.from("patients").insert({
    id: userId,
    name: patient.name,
    email: patient.email,
  }).select();
  if (e) {
    if (e.message.includes("duplicate")) {
      console.log("patient already exists", patient.email);
    } else {
      console.error("insert patient", patient.email, e.message);
    }
  } else {
    console.log("created", patient.email);
  }
}

// Create admin users
for (const admin of admins) {
  const hashedPassword = await bcrypt.hash(admin.password, 10);
  
  const { error: e } = await supabase.from("system_admins").insert({
    email: admin.email,
    password: hashedPassword,
  }).select();
  if (e) {
    if (e.message.includes("duplicate")) {
      console.log("admin already exists", admin.email);
    } else {
      console.error("insert admin", admin.email, e.message);
    }
  } else {
    console.log("created admin", admin.email);
  }
}

const d1 = doctorIds["doctor1@test.com"];
const d2 = doctorIds["doctor2@test.com"];
const d3 = doctorIds["doctor3@test.com"];
const p1 = patientIds["patient1@test.com"];

const { data: slots, error: slotsError } = await supabase.from("slots").insert([
  { doctor_id: d1, start_time: "2026-04-28 09:00:00+00", end_time: "2026-04-28 10:00:00+00", is_booked: true  },
  { doctor_id: d1, start_time: "2026-04-29 10:00:00+00", end_time: "2026-04-29 11:00:00+00", is_booked: false },
  { doctor_id: d1, start_time: "2026-05-04 09:00:00+00", end_time: "2026-05-04 10:00:00+00", is_booked: false },
  { doctor_id: d1, start_time: "2026-05-06 11:00:00+00", end_time: "2026-05-06 12:00:00+00", is_booked: false },
  { doctor_id: d2, start_time: "2026-04-28 11:00:00+00", end_time: "2026-04-28 12:00:00+00", is_booked: false },
  { doctor_id: d2, start_time: "2026-04-30 09:00:00+00", end_time: "2026-04-30 10:00:00+00", is_booked: false },
  { doctor_id: d2, start_time: "2026-05-05 10:00:00+00", end_time: "2026-05-05 11:00:00+00", is_booked: false },
  { doctor_id: d2, start_time: "2026-05-07 09:00:00+00", end_time: "2026-05-07 10:00:00+00", is_booked: false },
  { doctor_id: d3, start_time: "2026-04-29 09:00:00+00", end_time: "2026-04-29 10:00:00+00", is_booked: false },
  { doctor_id: d3, start_time: "2026-04-30 11:00:00+00", end_time: "2026-04-30 12:00:00+00", is_booked: false },
  { doctor_id: d3, start_time: "2026-05-04 11:00:00+00", end_time: "2026-05-04 12:00:00+00", is_booked: false },
  { doctor_id: d3, start_time: "2026-05-07 10:00:00+00", end_time: "2026-05-07 11:00:00+00", is_booked: false },
]).select();

if (slotsError) { console.error("insert slots", slotsError.message); process.exit(1); }
console.log("created slots");

const bookedSlot = slots.find((s) => s.doctor_id === d1 && s.is_booked === true);

const { error: apptError } = await supabase.from("appointments").insert({
  patient_id: p1,
  doctor_id: d1,
  slot_id: bookedSlot.id,
  status: "active",
});
if (apptError) console.error("insert appointment", apptError.message);
else console.log("created pre-existing appointment");

console.log("done");
