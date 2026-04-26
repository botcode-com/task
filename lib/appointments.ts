export type AppointmentStatus = "active" | "done" | "cancelled";

export function validateSlotAvailable(isBooked: boolean): string | null {
  return isBooked ? "Slot is already booked" : null;
}

export function validateAppointmentActive(status: AppointmentStatus): string | null {
  return status !== "active" ? `Appointment is already ${status}` : null;
}

export function validatePatientCancelTime(
  startTime: string,
  isDoctor: boolean,
  now = Date.now()
): string | null {
  if (isDoctor) return null;
  const startMs = new Date(startTime).getTime();
  if (Number.isNaN(startMs)) return "Invalid appointment start time";
  const diffHours = (startMs - now) / (1000 * 60 * 60);
  return diffHours < 1
    ? "Cannot cancel an appointment starting in less than 1 hour"
    : null;
}

export function validateNoActiveAppointmentWithDoctor(hasActive: boolean): string | null {
  return hasActive
    ? "You already have an active appointment with this doctor"
    : null;
}
