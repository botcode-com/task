import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";
import {
  validateAppointmentActive,
  validatePatientCancelTime,
  AppointmentStatus,
} from "@/lib/appointments";

export async function POST(req: NextRequest) {
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const {
    data: { user },
    error: authError,
  } = await supabaseAdmin.auth.getUser(token);
  if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { appointmentId, action } = await req.json();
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

  const startTime = (appointment.slots as { start_time: string }).start_time;
  const timeError = validatePatientCancelTime(startTime, isDoctor);
  if (timeError) return NextResponse.json({ error: timeError }, { status: 409 });

  const newStatus = action === "done" ? "done" : "cancelled";
  await supabaseAdmin.from("appointments").update({ status: newStatus }).eq("id", appointmentId);

  if (newStatus === "cancelled") {
    await supabaseAdmin.from("slots").update({ is_booked: false }).eq("id", appointment.slot_id);
  }

  return NextResponse.json({ success: true, status: newStatus });
}
