import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: NextRequest) {
  try {
    const { slotId, doctorId, patientId } = await req.json();

    if (!slotId || !doctorId || !patientId) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const { data: slot } = await supabase
      .from("slots")
      .select("*")
      .eq("id", slotId)
      .single();

    if (!slot || slot.is_booked) {
      return NextResponse.json(
        { error: "Slot already booked" },
        { status: 400 }
      );
    }

    const { data: existing } = await supabase
      .from("appointments")
      .select("id")
      .eq("patient_id", patientId)
      .eq("doctor_id", doctorId)
      .eq("status", "active");

    if (existing && existing.length > 0) {
      return NextResponse.json(
        { error: "You already have an active appointment with this doctor" },
        { status: 400 }
      );
    }

    const { error: insertError } = await supabase
      .from("appointments")
      .insert({
        patient_id: patientId,
        doctor_id: doctorId,
        slot_id: slotId,
        status: "active",
      });

    if (insertError) throw insertError;

    await supabase
      .from("slots")
      .update({ is_booked: true })
      .eq("id", slotId);

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: "Booking failed" },
      { status: 500 }
    );
  }
}