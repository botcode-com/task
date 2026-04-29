import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/appointments/book/route";
import { supabaseAdmin } from "@/lib/supabase-server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

describe("Booking Flow", () => {
  let token: string;
  let patientId: string;
  let slotId: string;
  let doctorId: string;
  let createdAppointmentId: string | null = null;

  beforeAll(async () => {
    // Sign in as patient2 — no pre-existing appointments from seed
    const client = createClient(supabaseUrl, supabaseAnonKey);
    const { data: { session }, error: signInError } = await client.auth.signInWithPassword({
      email: process.env.TEST_PATIENT2_EMAIL!,
      password: process.env.TEST_PATIENT2_PASSWORD!,
    });
    if (signInError || !session) throw new Error(`Sign-in failed: ${signInError?.message ?? "no session"}`);
    token = session.access_token;
    patientId = session.user.id;

    // Find any available slot
    const { data: slot, error: slotError } = await supabaseAdmin
      .from("slots")
      .select("id, doctor_id")
      .eq("is_booked", false)
      .limit(1)
      .single();
    if (slotError || !slot) throw new Error("No available slot found for testing");
    slotId = slot.id;
    doctorId = slot.doctor_id;
  });

  afterAll(async () => {
    if (createdAppointmentId) {
      await supabaseAdmin.from("appointments").delete().eq("id", createdAppointmentId);
    }
    if (slotId) {
      await supabaseAdmin.from("slots").update({ is_booked: false }).eq("id", slotId);
    }
  });

  it("creates an appointment in the database when a patient books an available slot", async () => {
    const req = new NextRequest("http://localhost/api/appointments/book", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ slotId, doctorId }),
    });

    const res = await POST(req);
    const data = await res.json();

    // Capture ID before any assertion so cleanup always runs
    createdAppointmentId = data.appointment?.id ?? null;

    expect(res.status).toBe(200);
    expect(data.appointment).toBeDefined();
    expect(data.appointment.patient_id).toBe(patientId);
    expect(data.appointment.status).toBe("active");

    // Verify the appointment exists in the database
    const { data: dbAppt } = await supabaseAdmin
      .from("appointments")
      .select("id, status, patient_id")
      .eq("id", createdAppointmentId!)
      .single();

    expect(dbAppt).not.toBeNull();
    expect(dbAppt!.status).toBe("active");
    expect(dbAppt!.patient_id).toBe(patientId);
  });
});
