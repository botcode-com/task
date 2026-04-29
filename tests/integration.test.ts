import "dotenv/config";
import { createClient } from "@supabase/supabase-js";


const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

let testSlotId: string;
let testPatientId: string;
let testDoctorId: string;
let appointmentId: string;

// 🔹 BOOKING FLOW
test("Booking Flow - patient books available slot", async () => {
  // 1️⃣ Get a free slot
  const { data: slot } = await supabase
    .from("slots")
    .select("*")
    .eq("is_booked", false)
    .limit(1)
    .single();

  expect(slot).toBeTruthy();

  testSlotId = slot.id;
  testDoctorId = slot.doctor_id;

  // 2️⃣ Get a patient
  const { data: patient } = await supabase
    .from("patients")
    .select("*")
    .limit(1)
    .single();

  expect(patient).toBeTruthy();

  testPatientId = patient.id;

  // 3️⃣ Create appointment
  const { data: appt, error } = await supabase
    .from("appointments")
    .insert({
      patient_id: testPatientId,
      doctor_id: testDoctorId,
      slot_id: testSlotId,
      status: "active",
    })
    .select()
    .single();

  expect(error).toBeNull();
  expect(appt).toBeTruthy();

  appointmentId = appt.id;

  // 4️⃣ Mark slot booked
  await supabase
    .from("slots")
    .update({ is_booked: true })
    .eq("id", testSlotId);

  // 5️⃣ Verify in DB
  const { data: check } = await supabase
    .from("appointments")
    .select("*")
    .eq("id", appointmentId)
    .single();

  expect(check).toBeTruthy();
});


// 🔹 CANCELLATION FLOW
test("Cancellation Flow - valid cancel updates status", async () => {
  // 1️⃣ Cancel appointment
  const { error } = await supabase
    .from("appointments")
    .update({ status: "cancelled" })
    .eq("id", appointmentId);

  expect(error).toBeNull();

  // 2️⃣ Verify status
  const { data: updated } = await supabase
    .from("appointments")
    .select("status")
    .eq("id", appointmentId)
    .single();

  expect(updated.status).toBe("cancelled");

  // 3️⃣ Free slot
  await supabase
    .from("slots")
    .update({ is_booked: false })
    .eq("id", testSlotId);
});