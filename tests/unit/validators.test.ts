import {
  validateBookAppointment,
  validateCancelAppointment,
} from "@/lib/validators/appointment.validator";

describe("Appointment Validators - Unit Tests", () => {
  describe("validateBookAppointment", () => {
    it("should validate correct book appointment input", () => {
      const result = validateBookAppointment({
        slotId: "123",
        doctorId: "456",
      });
      expect(result).toEqual({ slotId: "123", doctorId: "456" });
    });

    it("should throw error if slotId is missing", () => {
      expect(() =>
        validateBookAppointment({ doctorId: "456" })
      ).toThrow("slotId is required");
    });

    it("should throw error if doctorId is missing", () => {
      expect(() =>
        validateBookAppointment({ slotId: "123" })
      ).toThrow("doctorId is required");
    });

    it("should throw error if slotId is not a string", () => {
      expect(() =>
        validateBookAppointment({ slotId: 123, doctorId: "456" })
      ).toThrow("slotId is required");
    });
  });

  describe("validateCancelAppointment", () => {
    it("should validate correct cancel appointment input with cancel action", () => {
      const result = validateCancelAppointment({
        appointmentId: "123",
        action: "cancel",
      });
      expect(result).toEqual({ appointmentId: "123", action: "cancel" });
    });

    it("should validate correct cancel appointment input with done action", () => {
      const result = validateCancelAppointment({
        appointmentId: "123",
        action: "done",
      });
      expect(result).toEqual({ appointmentId: "123", action: "done" });
    });

    it("should throw error if appointmentId is missing", () => {
      expect(() =>
        validateCancelAppointment({ action: "cancel" })
      ).toThrow("appointmentId is required");
    });

    it("should throw error if action is missing", () => {
      expect(() =>
        validateCancelAppointment({ appointmentId: "123" })
      ).toThrow("action is required");
    });

    it("should throw error if action is invalid", () => {
      expect(() =>
        validateCancelAppointment({
          appointmentId: "123",
          action: "invalid",
        })
      ).toThrow("action must be 'cancel' or 'done'");
    });

    it("should throw error if appointmentId is not a string", () => {
      expect(() =>
        validateCancelAppointment({
          appointmentId: 123,
          action: "cancel",
        })
      ).toThrow("appointmentId is required");
    });
  });
});
