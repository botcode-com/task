import { createAdminClient } from "@/lib/auth-utils";

interface AppointmentData {
  patient_id: string;
  doctor_id: string;
  slot_id: string;
  status: string;
}

export const appointmentService = {
  async bookAppointment(
    userId: string,
    slotId: string,
    doctorId: string
  ): Promise<{ appointment: AppointmentData; message: string }> {
    const supabase = createAdminClient();

    // Verify patient exists
    const { data: patient } = await supabase
      .from("patients")
      .select("id")
      .eq("id", userId)
      .maybeSingle();

    if (!patient) {
      throw new Error("Patient not found");
    }

    // Atomically claim the slot
    const { data: slot, error: slotError } = await supabase
      .from("slots")
      .update({ is_booked: true })
      .eq("id", slotId)
      .eq("is_booked", false)
      .select()
      .maybeSingle();

    if (slotError) {
      throw new Error("Slot operation failed");
    }

    if (!slot) {
      throw new Error("Slot is unavailable or already booked");
    }

    // Check if patient already has an active appointment with this doctor
    const { data: existingAppointment } = await supabase
      .from("appointments")
      .select("id")
      .eq("patient_id", userId)
      .eq("doctor_id", doctorId)
      .eq("status", "active")
      .maybeSingle();

    if (existingAppointment) {
      // Rollback slot
      await supabase.from("slots").update({ is_booked: false }).eq("id", slotId);
      throw new Error("You already have an active appointment with this doctor");
    }

    // Create appointment
    const { data: appointment, error: appointmentError } = await supabase
      .from("appointments")
      .insert({
        patient_id: userId,
        doctor_id: doctorId,
        slot_id: slotId,
        status: "active",
      })
      .select()
      .single();

    if (appointmentError || !appointment) {
      // Rollback slot
      await supabase.from("slots").update({ is_booked: false }).eq("id", slotId);
      throw new Error("Failed to create appointment");
    }

    return {
      appointment,
      message: "Appointment booked successfully",
    };
  },

  async cancelAppointment(
    userId: string,
    appointmentId: string,
    action: "cancel" | "done"
  ): Promise<{ message: string; status: string }> {
    const supabase = createAdminClient();

    // Get appointment
    const { data: appointment } = await supabase
      .from("appointments")
      .select("*")
      .eq("id", appointmentId)
      .maybeSingle();

    if (!appointment) {
      throw new Error("Appointment not found");
    }

    // Check authorization
    const isPatient = appointment.patient_id === userId;
    const isDoctor = appointment.doctor_id === userId;

    if (!isPatient && !isDoctor) {
      throw new Error("Unauthorized");
    }

    // Check appointment status
    if (appointment.status !== "active") {
      throw new Error(`Cannot ${action} an appointment that is already ${appointment.status}`);
    }

    // Update appointment status
    const newStatus = action === "done" ? "done" : "cancelled";
    const { error: updateError } = await supabase
      .from("appointments")
      .update({ status: newStatus })
      .eq("id", appointmentId);

    if (updateError) {
      throw new Error("Failed to update appointment");
    }

    // If cancelling, mark slot as not booked
    if (action === "cancel") {
      await supabase
        .from("slots")
        .update({ is_booked: false })
        .eq("id", appointment.slot_id);
    }

    return {
      message: `Appointment ${newStatus} successfully`,
      status: newStatus,
    };
  },
};
