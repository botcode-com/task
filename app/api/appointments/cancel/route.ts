import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: NextRequest) {
  try {
    const { appointmentId, action, patientId, doctorId } = await req.json();

    if (!appointmentId || !action) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const { data: appt } = await supabase
      .from("appointments")
      .select("*, slots(start_time)")
      .eq("id", appointmentId)
      .single();

    if (!appt) {
      return NextResponse.json(
        { error: "Appointment not found" },
        { status: 404 }
      );
    }

    if (appt.status !== "active") {
      return NextResponse.json(
        { error: "Appointment already completed/cancelled" },
        { status: 400 }
      );
    }

    if (action === "cancel") {
      if (patientId) {
        const start = new Date(appt.slots.start_time).getTime();
        const now = Date.now();
        const diffHours = (start - now) / (1000 * 60 * 60);

        if (diffHours < 1) {
          return NextResponse.json(
            { error: "Cannot cancel less than 1 hour before appointment" },
            { status: 400 }
          );
        }
      }

      await supabase
        .from("appointments")
        .update({ status: "cancelled" })
        .eq("id", appointmentId);

      await supabase
        .from("slots")
        .update({ is_booked: false })
        .eq("id", appt.slot_id);

      return NextResponse.json({ success: true });
    }

    if (action === "done") {
      if (!doctorId) {
        return NextResponse.json(
          { error: "Doctor only action" },
          { status: 403 }
        );
      }

      await supabase
        .from("appointments")
        .update({ status: "done" })
        .eq("id", appointmentId);

      return NextResponse.json({ success: true });
    }

    return NextResponse.json(
      { error: "Invalid action" },
      { status: 400 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: "Request failed" },
      { status: 500 }
    );
  }
}