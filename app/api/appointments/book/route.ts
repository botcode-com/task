import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";
import { validateNoActiveAppointmentWithDoctor } from "@/lib/appointments";

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization") ?? "";
  const spaceIdx = authHeader.indexOf(" ");
  const token =
    spaceIdx !== -1 && authHeader.slice(0, spaceIdx).toLowerCase() === "bearer"
      ? authHeader.slice(spaceIdx + 1).trim()
      : null;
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

  let slotId: string;
  try {
    const body = await req.json();
    slotId = body.slotId;
  } catch {
    return NextResponse.json({ error: "Invalid or missing JSON body" }, { status: 400 });
  }
  if (!slotId) return NextResponse.json({ error: "slotId is required" }, { status: 400 });

  // Atomically claim the slot — only succeeds if is_booked is currently false
  const { data: slot } = await supabaseAdmin
    .from("slots")
    .update({ is_booked: true })
    .eq("id", slotId)
    .eq("is_booked", false)
    .select("id, doctor_id")
    .maybeSingle();

  if (!slot) return NextResponse.json({ error: "Slot is already booked" }, { status: 409 });

  // Check for duplicate active appointment with the same doctor (doctor_id comes from slot, not client)
  const { data: existing } = await supabaseAdmin
    .from("appointments")
    .select("id")
    .eq("patient_id", user.id)
    .eq("doctor_id", slot.doctor_id)
    .eq("status", "active")
    .maybeSingle();

  const duplicateError = validateNoActiveAppointmentWithDoctor(!!existing);
  if (duplicateError) {
    // Release the slot we just claimed
    await supabaseAdmin.from("slots").update({ is_booked: false }).eq("id", slotId);
    return NextResponse.json({ error: duplicateError }, { status: 409 });
  }

  const { data: appointment, error: insertError } = await supabaseAdmin
    .from("appointments")
    .insert({ patient_id: user.id, doctor_id: slot.doctor_id, slot_id: slotId })
    .select()
    .single();

  if (insertError) {
    await supabaseAdmin.from("slots").update({ is_booked: false }).eq("id", slotId);
    // Unique constraint violation on (patient_id, doctor_id) WHERE status='active'
    if (insertError.code === "23505") {
      return NextResponse.json({ error: "You already have an active appointment with this doctor" }, { status: 409 });
    }
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  return NextResponse.json({ appointment });
}
