import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/appointments/cancel/route";
import { supabaseAdmin } from "@/lib/supabase-server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

describe("Cancellation Flow", () => {
  let token: string;
  let appointmentId: string;
  let testSlotId: string;

  beforeAll(async () => {
    // Sign in as patient3 — separate from booking integration test
    const client = createClient(supabaseUrl, supabaseAnonKey);
    const {
      data: { session },
    } = await client.auth.signInWithPassword({
      email: "patient3@test.com",
      password: "patient123",
    });
    token = session!.access_token;
    const patientId = session!.user.id;

    // Find a slot that starts more than 1 hour from now (required for patient cancellation)
    const { data: slot } = await supabaseAdmin
      .from("slots")
      .select("id, doctor_id")
      .eq("is_booked", false)
      .gt("start_time", new Date(Date.now() + 60 * 60 * 1000).toISOString())
      .limit(1)
      .single();

    testSlotId = slot!.id;

    // Create a test appointment directly in the database
    const { data: appt } = await supabaseAdmin
      .from("appointments")
      .insert({
        patient_id: patientId,
        doctor_id: slot!.doctor_id,
        slot_id: testSlotId,
        status: "active",
      })
      .select()
      .single();

    appointmentId = appt!.id;
    await supabaseAdmin.from("slots").update({ is_booked: true }).eq("id", testSlotId);
  });

  afterAll(async () => {
    await supabaseAdmin.from("appointments").delete().eq("id", appointmentId);
    await supabaseAdmin.from("slots").update({ is_booked: false }).eq("id", testSlotId);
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
