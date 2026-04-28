export interface BookAppointmentInput {
  slotId: string;
  doctorId: string;
}

export interface CancelAppointmentInput {
  appointmentId: string;
  action: "cancel" | "done";
}

export function validateBookAppointment(data: unknown): BookAppointmentInput {
  const input = data as Partial<BookAppointmentInput>;

  if (!input.slotId || typeof input.slotId !== "string") {
    throw new Error("slotId is required and must be a string");
  }

  if (!input.doctorId || typeof input.doctorId !== "string") {
    throw new Error("doctorId is required and must be a string");
  }

  return { slotId: input.slotId, doctorId: input.doctorId };
}

export function validateCancelAppointment(data: unknown): CancelAppointmentInput {
  const input = data as Partial<CancelAppointmentInput>;

  if (!input.appointmentId || typeof input.appointmentId !== "string") {
    throw new Error("appointmentId is required and must be a string");
  }

  if (!input.action) {
    throw new Error("action is required");
  }

  if (!["cancel", "done"].includes(input.action)) {
    throw new Error("action must be 'cancel' or 'done'");
  }

  return { appointmentId: input.appointmentId, action: input.action };
}

