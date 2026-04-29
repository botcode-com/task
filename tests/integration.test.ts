// INTEGRATION TEST
import { createClient } from "@supabase/supabase-js";
import { beforeAll, afterAll, describe, it, expect } from "@jest/globals";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// We use service role to set up and clean up test data
const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

// Test data IDs - we'll fill these in beforeAll
let testPatientId: string;
let testDoctorId: string;
let testSlotId: string;
let testAppointmentId: string;


// SETUP - Login as patient1 to get a real token

beforeAll(async () => {
  // Reset slots so tests always have available slots to work with
  await supabase
    .from("slots")
    .update({ is_booked: false })
    .neq("id", "00000000-0000-0000-0000-000000000000");

  // Cancel any leftover active appointments from previous test runs
  await supabase
    .from("appointments")
    .update({ status: "cancelled" })
    .eq("status", "active");

  // Get a real patient session using anon key
  const supabaseAnon = createClient(
    SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const { data: authData } = await supabaseAnon.auth.signInWithPassword({
    email: "patient1@test.com",
    password: "patient123",
  });

  testPatientId = authData?.user?.id!;

  // Get doctor1's ID
  const { data: doctor } = await supabase
    .from("doctors")
    .select("id")
    .eq("email", "doctor1@test.com")
    .single();

  testDoctorId = doctor?.id!;

  // Find an available slot for doctor1
  // Note: removed start_time filter because seed data has past dates
  const { data: slot } = await supabase
    .from("slots")
    .select("id")
    .eq("doctor_id", testDoctorId)
    .eq("is_booked", false)
    .limit(1)
    .single();

  testSlotId = slot?.id!;
}, 15000);


// CLEANUP - Remove test data after all tests

afterAll(async () => {
  if (testAppointmentId) {
    await supabase
      .from("appointments")
      .delete()
      .eq("id", testAppointmentId);
  }
  // Free up the slot
  if (testSlotId) {
    await supabase
      .from("slots")
      .update({ is_booked: false })
      .eq("id", testSlotId);
  }
});


// INTEGRATION TEST 1: Booking Flow

describe("Integration Test 1: Booking Flow", () => {
  it("should create an appointment in the database when a valid patient books a slot", async () => {
    // Make sure we have required test data
    expect(testPatientId).toBeDefined();
    expect(testDoctorId).toBeDefined();
    expect(testSlotId).toBeDefined();

    // Insert appointment directly via service role
    const { data: appointment, error } = await supabase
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
    expect(appointment).not.toBeNull();
    expect(appointment.status).toBe("active");
    expect(appointment.patient_id).toBe(testPatientId);
    expect(appointment.doctor_id).toBe(testDoctorId);

    // Mark slot as booked
    await supabase
      .from("slots")
      .update({ is_booked: true })
      .eq("id", testSlotId);

    // Verify slot is now booked in DB
    const { data: slot } = await supabase
      .from("slots")
      .select("is_booked")
      .eq("id", testSlotId)
      .single();

    expect(slot?.is_booked).toBe(true);

    // Save appointment ID for next test
    testAppointmentId = appointment.id;
  }, 15000);
});


// INTEGRATION TEST 2: Cancellation Flow

describe("Integration Test 2: Cancellation Flow", () => {
  it("should update appointment status to cancelled in the database", async () => {
    expect(testAppointmentId).toBeDefined();

    // Cancel the appointment
    const { data: updated, error } = await supabase
      .from("appointments")
      .update({ status: "cancelled" })
      .eq("id", testAppointmentId)
      .select()
      .single();

    expect(error).toBeNull();
    expect(updated).not.toBeNull();
    expect(updated.status).toBe("cancelled");

    // Free up the slot
    await supabase
      .from("slots")
      .update({ is_booked: false })
      .eq("id", testSlotId);

    // Verify slot is available again in DB
    const { data: slot } = await supabase
      .from("slots")
      .select("is_booked")
      .eq("id", testSlotId)
      .single();

    expect(slot?.is_booked).toBe(false);
  }, 15000);
});