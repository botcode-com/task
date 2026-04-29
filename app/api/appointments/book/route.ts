import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { appointmentId, action } = body;

    if (!appointmentId || !action) {
      return NextResponse.json(
        { error: "Missing appointmentId or action" },
        { status: 400 }
      );
    }

    // ✅ STEP 1: Get logged-in user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // ✅ STEP 2: Check if doctor
    const { data: doctor } = await supabase
      .from("doctors")
      .select("id")
      .eq("id", user.id)
      .single();

    const isDoctor = !!doctor;

    // ❌ Only doctor can mark "done"
    if (action === "done" && !isDoctor) {
      return NextResponse.json(
        { error: "Only doctor can mark appointment as done" },
        { status: 403 }
      );
    }

    // ✅ STEP 3: Get appointment
    const { data: appt } = await supabase
      .from("appointments")
      .select("*")
      .eq("id", appointmentId)
      .single();

    if (!appt) {
      return NextResponse.json(
        { error: "Appointment not found" },
        { status: 404 }
      );
    }

    // ❌ Patient can only cancel their own appointment
    if (!isDoctor && appt.patient_id !== user.id) {
      return NextResponse.json(
        { error: "Not allowed" },
        { status: 403 }
      );
    }

    // ✅ STEP 4: Update status
    const newStatus = action === "done" ? "done" : "cancelled";

    const { error: updateError } = await supabase
      .from("appointments")
      .update({ status: newStatus })
      .eq("id", appointmentId);

    if (updateError) {
      return NextResponse.json(
        { error: updateError.message },
        { status: 500 }
      );
    }

    // ✅ STEP 5: Free slot if cancelled
    if (newStatus === "cancelled") {
      await supabase
        .from("slots")
        .update({ is_booked: false })
        .eq("id", appt.slot_id);
    }

    return NextResponse.json({ success: true });

  } catch (err: any) {
    return NextResponse.json(
      { error: err.message },
      { status: 500 }
    );
  }
}