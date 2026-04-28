import { createClient } from "@supabase/supabase-js";
import { POST as bookAppointment } from "@/app/api/appointments/book/route";
import { POST as cancelAppointment } from "@/app/api/appointments/cancel/route";
import { NextRequest } from "next/server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabaseAdmin = createClient(supabaseUrl, serviceKey);

describe("Appointment Integration Tests", () => {
  let patientToken: string;
  let patientId: string;
  let doctorId: string;
  let slotId: string;
  let appointmentId: string | null = null;

  beforeAll(async () => {
    // Create patient user and authenticate
    const patientEmail = `patient-integration-${Date.now()}@test.com`;
    const patientPassword = "Test@123456";

    const { data: patientUser } = await supabaseAdmin.auth.admin.createUser({
      email: patientEmail,
      password: patientPassword,
      email_confirm: true,
    });

    patientId = patientUser?.user?.id!;

    // Create patient record
    await supabaseAdmin.from("patients").insert({
      id: patientId,
      name: "Integration Test Patient",
      email: patientEmail,
    });

    // Sign in patient
    const client = createClient(supabaseUrl, supabaseAnonKey);
    const { data: session } = await client.auth.signInWithPassword({
      email: patientEmail,
      password: patientPassword,
    });

    patientToken = session?.session?.access_token!;

    // Create doctor
    const doctorEmail = `doctor-integration-${Date.now()}@test.com`;
    const { data: doctorUser } = await supabaseAdmin.auth.admin.createUser({
      email: doctorEmail,
      password: "test123456",
      email_confirm: true,
    });

    doctorId = doctorUser?.user?.id!;

    // Create doctor record
    await supabaseAdmin.from("doctors").insert({
      id: doctorId,
      name: "Integration Test Doctor",
      specialty: "Cardiology",
      email: doctorEmail,
    });

    // Create slot
    const { data: slot } = await supabaseAdmin
      .from("slots")
      .insert({
        doctor_id: doctorId,
        start_time: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
        end_time: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),
        is_booked: false,
      })
      .select()
      .single();

    slotId = slot?.id!;
  });

  afterAll(async () => {
    // Cleanup appointment
    if (appointmentId) {
      await supabaseAdmin.from("appointments").delete().eq("id", appointmentId);
    }

    // Cleanup slot
    if (slotId) {
      await supabaseAdmin.from("slots").delete().eq("id", slotId);
    }

    // Cleanup patients
    await supabaseAdmin.from("patients").delete().eq("id", patientId);

    // Cleanup doctors
    await supabaseAdmin.from("doctors").delete().eq("id", doctorId);

    // Delete auth users
    await supabaseAdmin.auth.admin.deleteUser(patientId);
    await supabaseAdmin.auth.admin.deleteUser(doctorId);
  });

  describe("Integration Test 1: Booking Flow", () => {
    it("should book appointment successfully - valid patient books available slot", async () => {
      const req = new NextRequest("http://localhost/api/appointments/book", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${patientToken}`,
        },
        body: JSON.stringify({
          slotId,
          doctorId,
        }),
      });

      const res = await bookAppointment(req);
      const data = await res.json();

      // Response validation
      expect(res.status).toBe(201);
      expect(data.appointment).toBeDefined();
      expect(data.message).toBe("Appointment booked successfully");

      appointmentId = data.appointment.id;

      // Verify appointment created in database
      const { data: dbAppt } = await supabaseAdmin
        .from("appointments")
        .select("id, status, patient_id, doctor_id, slot_id")
        .eq("id", appointmentId)
        .single();

      expect(dbAppt).not.toBeNull();
      expect(dbAppt?.status).toBe("active");
      expect(dbAppt?.patient_id).toBe(patientId);
      expect(dbAppt?.doctor_id).toBe(doctorId);
      expect(dbAppt?.slot_id).toBe(slotId);

      // Verify slot marked as booked
      const { data: dbSlot } = await supabaseAdmin
        .from("slots")
        .select("is_booked")
        .eq("id", slotId)
        .single();

      expect(dbSlot?.is_booked).toBe(true);
    });
  });

  describe("Integration Test 2: Cancellation Flow", () => {
    let cancelAppointmentId: string;

    beforeAll(async () => {
      // Create new appointment for cancellation test
      const { data: newSlot } = await supabaseAdmin
        .from("slots")
        .insert({
          doctor_id: doctorId,
          start_time: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
          end_time: new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString(),
          is_booked: false,
        })
        .select()
        .single();

      const newSlotId = newSlot?.id!;

      // Book appointment
      const { data: newAppt } = await supabaseAdmin
        .from("appointments")
        .insert({
          patient_id: patientId,
          doctor_id: doctorId,
          slot_id: newSlotId,
          status: "active",
        })
        .select()
        .single();

      cancelAppointmentId = newAppt?.id!;
    });

    afterAll(async () => {
      // Cleanup
      const { data: appt } = await supabaseAdmin
        .from("appointments")
        .select("slot_id")
        .eq("id", cancelAppointmentId)
        .single();

      if (appt?.slot_id) {
        await supabaseAdmin.from("slots").delete().eq("id", appt.slot_id);
      }

      await supabaseAdmin.from("appointments").delete().eq("id", cancelAppointmentId);
    });

    it("should cancel appointment successfully - valid cancellation request", async () => {
      const req = new NextRequest("http://localhost/api/appointments/cancel", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${patientToken}`,
        },
        body: JSON.stringify({
          appointmentId: cancelAppointmentId,
          action: "cancel",
        }),
      });

      const res = await cancelAppointment(req);
      const data = await res.json();

      // Response validation
      expect(res.status).toBe(200);
      expect(data.message).toBe("Appointment cancelled successfully");
      expect(data.status).toBe("cancelled");

      // Verify appointment status updated in database
      const { data: dbAppt } = await supabaseAdmin
        .from("appointments")
        .select("status, slot_id")
        .eq("id", cancelAppointmentId)
        .single();

      expect(dbAppt?.status).toBe("cancelled");

      // Verify slot marked as not booked
      const { data: dbSlot } = await supabaseAdmin
        .from("slots")
        .select("is_booked")
        .eq("id", dbAppt?.slot_id)
        .single();

      expect(dbSlot?.is_booked).toBe(false);
    });
  });
});

