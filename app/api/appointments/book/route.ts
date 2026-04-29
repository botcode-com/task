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

    const { slot_id, doctor_id } = await req.json();
    if (!slot_id || !doctor_id) {
      return NextResponse.json({ error: "slot_id and doctor_id are required" }, { status: 400 });
    }

    // Check existing appointment with this doctor
    const { data: existing } = await supabase
      .from("appointments")
      .select("*")
      .eq("patient_id", user.id)
      .eq("doctor_id", doctor_id)
      .eq("status", "active")
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { error: "You already have an active appointment with this doctor" },
        { status: 409 }
      );
    }

    // ✅ RACE CONDITION FIX
    // Atomically mark slot as booked ONLY if it's still available
    // If two patients try at the same time, only one will match is_booked: false
    const { data: slot, error: slotError } = await supabase
      .from("slots")
      .update({ is_booked: true })
      .eq("id", slot_id)
      .eq("is_booked", false)  // ← key line, only updates if still free
      .select()
      .single();

    if (slotError || !slot) {
      return NextResponse.json(
        { error: "Slot is no longer available" },
        { status: 409 }
      );
    }

    // Now safely create the appointment
    const { data: appointment, error: insertError } = await supabase
      .from("appointments")
      .insert({
        patient_id: user.id,
        doctor_id: doctor_id,
        slot_id: slot_id,
        status: "active",
      })
      .select()
      .single();

    if (insertError) {
      // ✅ ROLLBACK — free the slot if appointment creation failed
      await supabase
        .from("slots")
        .update({ is_booked: false })
        .eq("id", slot_id);

      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, appointment }, { status: 201 });

  } catch (err) {
    console.error("BOOK ROUTE ERROR:", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}