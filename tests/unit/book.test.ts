import { describe, it, expect } from "vitest";
import { validateSlotAvailable, validateNoActiveAppointmentWithDoctor } from "@/lib/appointments";

describe("validateSlotAvailable", () => {
  it("returns an error when the slot is already booked", () => {
    expect(validateSlotAvailable(true)).toBe("Slot is already booked");
  });

  it("returns null when the slot is available", () => {
    expect(validateSlotAvailable(false)).toBeNull();
  });
});

describe("validateNoActiveAppointmentWithDoctor", () => {
  it("returns an error when the patient already has an active appointment with this doctor", () => {
    expect(validateNoActiveAppointmentWithDoctor(true)).toBe(
      "You already have an active appointment with this doctor"
    );
  });

  it("returns null when the patient has no active appointment with this doctor", () => {
    expect(validateNoActiveAppointmentWithDoctor(false)).toBeNull();
  });
});
