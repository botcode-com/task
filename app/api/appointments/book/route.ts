import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";
import { validateSlotAvailable, validateNoActiveAppointmentWithDoctor } from "@/lib/appointments";

export async function POST(req: NextRequest) {
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const {
    data: { user },
    error: authError,
  } = await supabaseAdmin.auth.getUser(token);
  if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: patient } = await supabaseAdmin
    .from("patients")
    .select("id")
    .eq("id", user.id)
    .single();
  if (!patient) return NextResponse.json({ error: "Only patients can book appointments" }, { status: 403 });

  const { slotId, doctorId } = await req.json();
  if (!slotId || !doctorId)
    return NextResponse.json({ error: "slotId and doctorId are required" }, { status: 400 });

  const { data: slot } = await supabaseAdmin
    .from("slots")
    .select("id, is_booked")
    .eq("id", slotId)
    .single();
  if (!slot) return NextResponse.json({ error: "Slot not found" }, { status: 404 });

  const slotError = validateSlotAvailable(slot.is_booked);
  if (slotError) return NextResponse.json({ error: slotError }, { status: 409 });

  const { data: existing } = await supabaseAdmin
    .from("appointments")
    .select("id")
    .eq("patient_id", user.id)
    .eq("doctor_id", doctorId)
    .eq("status", "active")
    .maybeSingle();

  const duplicateError = validateNoActiveAppointmentWithDoctor(!!existing);
  if (duplicateError) return NextResponse.json({ error: duplicateError }, { status: 409 });

  const { data: appointment, error: insertError } = await supabaseAdmin
    .from("appointments")
    .insert({ patient_id: user.id, doctor_id: doctorId, slot_id: slotId })
    .select()
    .single();
  if (insertError) return NextResponse.json({ error: insertError.message }, { status: 500 });

  await supabaseAdmin.from("slots").update({ is_booked: true }).eq("id", slotId);

  return NextResponse.json({ appointment });
}
