import { describe, it, expect } from "vitest";
import { validateAppointmentActive, validatePatientCancelTime } from "@/lib/appointments";

describe("validateAppointmentActive", () => {
  it("returns an error when the appointment is already done", () => {
    expect(validateAppointmentActive("done")).not.toBeNull();
  });

  it("returns an error when the appointment is already cancelled", () => {
    expect(validateAppointmentActive("cancelled")).not.toBeNull();
  });

  it("returns null when the appointment is active", () => {
    expect(validateAppointmentActive("active")).toBeNull();
  });
});

describe("validatePatientCancelTime", () => {
  const now = Date.now();
  const in30Min = new Date(now + 30 * 60 * 1000).toISOString();
  const in2Hours = new Date(now + 2 * 60 * 60 * 1000).toISOString();

  it("returns an error when a patient tries to cancel within 1 hour of the appointment", () => {
    expect(validatePatientCancelTime(in30Min, false, now)).not.toBeNull();
  });

  it("returns null when a patient cancels more than 1 hour before the appointment", () => {
    expect(validatePatientCancelTime(in2Hours, false, now)).toBeNull();
  });

  it("returns null when a doctor cancels within 1 hour of the appointment", () => {
    expect(validatePatientCancelTime(in30Min, true, now)).toBeNull();
  });
});
