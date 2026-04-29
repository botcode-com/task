import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: NextRequest) {
  try {
    
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const token = authHeader.replace("Bearer ", "");

    
    const supabaseAuth = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { global: { headers: { Authorization: `Bearer ${token}` } } }
    );

    const { data: { user }, error: userError } = await supabaseAuth.auth.getUser();
    if (userError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    
    const { appointment_id, action } = await req.json();
    if (!appointment_id || !action) {
      return NextResponse.json({ error: "appointment_id and action are required" }, { status: 400 });
    }

    
    const { data: appointment, error: fetchError } = await supabase
      .from("appointments")
      .select("*, slots(*)")
      .eq("id", appointment_id)
      .single();

    if (fetchError || !appointment) {
      return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
    }

    
    if (appointment.status === "done" || appointment.status === "cancelled") {
      return NextResponse.json(
        { error: "Appointment is already " + appointment.status },
        { status: 409 }
      );
    }

    
    const { data: doctor } = await supabase
      .from("doctors")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();

    const isDoctor = !!doctor;

    
    if (!isDoctor) {
      if (action === "done") {
        return NextResponse.json(
          { error: "Patients cannot mark appointments as done" },
          { status: 403 }
        );
      }

      
      const slotStart = new Date(appointment.slots.start_time);
      const now = new Date();
      const diffHours = (slotStart.getTime() - now.getTime()) / (1000 * 60 * 60);

      if (diffHours > 0 &&diffHours < 1) {
        return NextResponse.json(
          { error: "Cannot cancel appointment starting in less than 1 hour" },
          { status: 409 }
        );
      }

      if (appointment.patient_id !== user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    } else {
      if (appointment.doctor_id !== user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    
    const { data: updated, error: updateError } = await supabase
      .from("appointments")
      .update({ status: action })
      .eq("id", appointment_id)
      .select()
      .single();

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    
    if (action === "cancelled") {
      await supabase
        .from("slots")
        .update({ is_booked: false })
        .eq("id", appointment.slot_id);
    }

    return NextResponse.json({ success: true, appointment: updated }, { status: 200 });

  } catch (err) {
    console.error("Cancel route error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}