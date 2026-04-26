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
    const {
      data: { session },
    } = await client.auth.signInWithPassword({
      email: "patient2@test.com",
      password: "patient123",
    });
    token = session!.access_token;
    patientId = session!.user.id;

    // Find any available slot
    const { data: slot } = await supabaseAdmin
      .from("slots")
      .select("id, doctor_id")
      .eq("is_booked", false)
      .limit(1)
      .single();
    slotId = slot!.id;
    doctorId = slot!.doctor_id;
  });

  afterAll(async () => {
    if (createdAppointmentId) {
      await supabaseAdmin.from("appointments").delete().eq("id", createdAppointmentId);
    }
    await supabaseAdmin.from("slots").update({ is_booked: false }).eq("id", slotId);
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

    expect(res.status).toBe(200);
    expect(data.appointment).toBeDefined();
    expect(data.appointment.patient_id).toBe(patientId);
    expect(data.appointment.status).toBe("active");

    createdAppointmentId = data.appointment.id;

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
