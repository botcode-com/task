import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";
import {
  validateAppointmentActive,
  validatePatientCancelTime,
  AppointmentStatus,
} from "@/lib/appointments";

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

  let appointmentId: string, action: string;
  try {
    const body = await req.json();
    appointmentId = body.appointmentId;
    action = body.action;
  } catch {
    return NextResponse.json({ error: "Invalid or missing JSON body" }, { status: 400 });
  }
  if (!appointmentId || !action)
    return NextResponse.json({ error: "appointmentId and action are required" }, { status: 400 });
  if (!["cancel", "done"].includes(action))
    return NextResponse.json({ error: "action must be cancel or done" }, { status: 400 });

  const { data: appointment } = await supabaseAdmin
    .from("appointments")
    .select("id, status, patient_id, doctor_id, slot_id, slots(start_time)")
    .eq("id", appointmentId)
    .single();
  if (!appointment) return NextResponse.json({ error: "Appointment not found" }, { status: 404 });

  const isDoctor = appointment.doctor_id === user.id;
  const isPatient = appointment.patient_id === user.id;
  if (!isDoctor && !isPatient) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

  if (action === "done" && !isDoctor)
    return NextResponse.json({ error: "Only doctors can mark appointments as done" }, { status: 403 });

  const activeError = validateAppointmentActive(appointment.status as AppointmentStatus);
  if (activeError) return NextResponse.json({ error: activeError }, { status: 409 });

  if (!appointment.slots)
    return NextResponse.json({ error: "Slot data missing for this appointment" }, { status: 500 });

  const startTime = (appointment.slots as { start_time: string }).start_time;
  const timeError = validatePatientCancelTime(startTime, isDoctor);
  if (timeError) return NextResponse.json({ error: timeError }, { status: 409 });

  const newStatus = action === "done" ? "done" : "cancelled";

  // Conditional update — only updates if the appointment is still active (prevents TOCTOU)
  const { data: updated } = await supabaseAdmin
    .from("appointments")
    .update({ status: newStatus })
    .eq("id", appointmentId)
    .eq("status", "active")
    .select("id")
    .maybeSingle();

  if (!updated) return NextResponse.json({ error: "Appointment is no longer active" }, { status: 409 });

  if (newStatus === "cancelled") {
    const { error: slotError } = await supabaseAdmin
      .from("slots")
      .update({ is_booked: false })
      .eq("id", appointment.slot_id);
    if (slotError) return NextResponse.json({ error: "Failed to release appointment slot" }, { status: 500 });
  }

  return NextResponse.json({ success: true, status: newStatus });
}
