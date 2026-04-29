import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { canCancelWithTime } from "@/lib/appointmentRules";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: NextRequest) {
  try {
    const { appointmentId, action } = await req.json();

    if (!appointmentId || !action) {
      return NextResponse.json(
        { error: "Missing appointmentId or action" },
        { status: 400 }
      );
    }

    // 1️⃣ Get appointment
    const { data: appt, error: apptError } = await supabase
      .from("appointments")
      .select("*")
      .eq("id", appointmentId)
      .single();

    if (apptError || !appt) {
      return NextResponse.json(
        { error: "Appointment not found" },
        { status: 404 }
      );
    }

    // ===============================
    // 🔥 ADD THIS BLOCK HERE
    // ===============================

    // Get slot time
    const { data: slot } = await supabase
      .from("slots")
      .select("start_time")
      .eq("id", appt.slot_id)
      .single();

    // Apply rule ONLY for cancel (not for "done")
    if (action === "cancel") {
      const canCancel = canCancelWithTime(slot.start_time);

      if (!canCancel) {
        return NextResponse.json(
          { error: "Cannot cancel within 1 hour of appointment" },
          { status: 400 }
        );
      }
    }

    // ===============================
    // 🔥 END OF NEW BLOCK
    // ===============================

    // 2️⃣ Update status
    const newStatus = action === "done" ? "done" : "cancelled";

    await supabase
      .from("appointments")
      .update({ status: newStatus })
      .eq("id", appointmentId);

    // 3️⃣ Free slot
    await supabase
      .from("slots")
      .update({ is_booked: false })
      .eq("id", appt.slot_id);

    return NextResponse.json({ success: true });

  } catch (err: any) {
    return NextResponse.json(
      { error: err.message },
      { status: 500 }
    );
  }
}