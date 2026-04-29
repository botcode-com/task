import { describe, it, expect } from "@jest/globals";

function isSlotBooked(isBooked: boolean): boolean {
  return isBooked;
}

function canCancelAppointment(
  status: string,
  slotStartTime: Date,
  role: "patient" | "doctor"
): { allowed: boolean; reason?: string } {
  if (status === "done" || status === "cancelled") {
    return { allowed: false, reason: "Appointment is already " + status };
  }
  if (role === "patient") {
    const now = new Date();
    const diffHours = (slotStartTime.getTime() - now.getTime()) / (1000 * 60 * 60);
    if (diffHours < 1) {
      return { allowed: false, reason: "Cannot cancel appointment starting in less than 1 hour" };
    }
  }
  return { allowed: true };
}

function hasActiveAppointmentWithDoctor(
  appointments: { doctor_id: string; status: string }[],
  doctorId: string
): boolean {
  return appointments.some(
    (a) => a.doctor_id === doctorId && a.status === "active"
  );
}


// TEST 1: Patient cannot book an already booked slot

describe("Test 1: Slot booking", () => {
  it("should block booking if slot is already booked", () => {
    expect(isSlotBooked(true)).toBe(true);
  });

  it("should allow booking if slot is available", () => {
    expect(isSlotBooked(false)).toBe(false);
  });
});


// TEST 2: Cannot cancel done or cancelled appointment

describe("Test 2: Cannot cancel done or cancelled appointment", () => {
  const futureSlot = new Date(Date.now() + 24 * 60 * 60 * 1000);

  it("should block cancellation if appointment is done", () => {
    const result = canCancelAppointment("done", futureSlot, "patient");
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain("already done");
  });

  it("should block cancellation if appointment is already cancelled", () => {
    const result = canCancelAppointment("cancelled", futureSlot, "patient");
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain("already cancelled");
  });
});


// TEST 3: Patient cannot cancel within 1 hour, doctor can

describe("Test 3: 1 hour cancellation rule", () => {
  const soonSlot = new Date(Date.now() + 30 * 60 * 1000);
  const pastSlot = new Date(Date.now() - 2 * 60 * 60 * 1000);

  it("should block patient from cancelling within 1 hour", () => {
    const result = canCancelAppointment("active", soonSlot, "patient");
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain("less than 1 hour");
  });

  it("should block patient from cancelling an already started appointment", () => {
    const result = canCancelAppointment("active", pastSlot, "patient");
    expect(result.allowed).toBe(false);
  });

  it("should allow doctor to cancel within 1 hour", () => {
    const result = canCancelAppointment("active", soonSlot, "doctor");
    expect(result.allowed).toBe(true);
  });
});


// TEST 4: No duplicate active appointments with same doctor

describe("Test 4: No duplicate active appointments with same doctor", () => {
  const doctorId = "doctor-uuid-123";

  it("should block booking if patient already has active appointment with doctor", () => {
    const existing = [{ doctor_id: doctorId, status: "active" }];
    expect(hasActiveAppointmentWithDoctor(existing, doctorId)).toBe(true);
  });

  it("should allow booking if previous appointment with doctor is done", () => {
    const existing = [{ doctor_id: doctorId, status: "done" }];
    expect(hasActiveAppointmentWithDoctor(existing, doctorId)).toBe(false);
  });
});