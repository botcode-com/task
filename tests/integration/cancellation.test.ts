import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/appointments/cancel/route";
import { supabaseAdmin } from "@/lib/supabase-server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

describe("Cancellation Flow", () => {
  let token: string;
  let appointmentId: string | undefined;
  let testSlotId: string | undefined;

  beforeAll(async () => {
    // Sign in as patient3 — separate from booking integration test
    const client = createClient(supabaseUrl, supabaseAnonKey);
    const { data: { session }, error: signInError } = await client.auth.signInWithPassword({
      email: process.env.TEST_PATIENT3_EMAIL!,
      password: process.env.TEST_PATIENT3_PASSWORD!,
    });
    if (signInError || !session) throw new Error(`Sign-in failed: ${signInError?.message ?? "no session"}`);
    token = session.access_token;
    const patientId = session.user.id;

    // Find a slot that starts more than 1 hour from now (required for patient cancellation)
    const { data: slot, error: slotError } = await supabaseAdmin
      .from("slots")
      .select("id, doctor_id")
      .eq("is_booked", false)
      .gt("start_time", new Date(Date.now() + 60 * 60 * 1000).toISOString())
      .limit(1)
      .single();
    if (slotError || !slot) throw new Error("No eligible slot found for testing (need a slot > 1 hour from now)");

    testSlotId = slot.id;

    // Create a test appointment directly in the database
    const { data: appt, error: apptError } = await supabaseAdmin
      .from("appointments")
      .insert({
        patient_id: patientId,
        doctor_id: slot.doctor_id,
        slot_id: testSlotId,
        status: "active",
      })
      .select()
      .single();
    if (apptError || !appt) throw new Error(`Failed to create test appointment: ${apptError?.message}`);

    appointmentId = appt.id;
    await supabaseAdmin.from("slots").update({ is_booked: true }).eq("id", testSlotId);
  });

  afterAll(async () => {
    if (appointmentId) await supabaseAdmin.from("appointments").delete().eq("id", appointmentId);
    if (testSlotId) await supabaseAdmin.from("slots").update({ is_booked: false }).eq("id", testSlotId);
  });

  it("updates the appointment status to cancelled in the database", async () => {
    const req = new NextRequest("http://localhost/api/appointments/cancel", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ appointmentId, action: "cancel" }),
    });

    const res = await POST(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.status).toBe("cancelled");

    // Verify the status was updated in the database
    const { data: dbAppt } = await supabaseAdmin
      .from("appointments")
      .select("status")
      .eq("id", appointmentId)
      .single();

    expect(dbAppt!.status).toBe("cancelled");
  });
});
