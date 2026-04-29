import {
  canBookSlot,
  canPatientCancel,
  canCancelWithTime,
  canBookSameDoctor,
  canDoctorCancel,
} from "../lib/appointmentRules";

// 1️⃣ Book already booked slot
test("cannot book already booked slot", () => {
  expect(canBookSlot(true)).toBe(false);
  expect(canBookSlot(false)).toBe(true);
});

// 2️⃣ Cancel done/cancelled
test("patient cannot cancel done/cancelled appointment", () => {
  expect(canPatientCancel("done")).toBe(false);
  expect(canPatientCancel("cancelled")).toBe(false);
  expect(canPatientCancel("active")).toBe(true);
});

// 3️⃣ Cancel within 1 hour
test("patient cannot cancel within 1 hour", () => {
  const future = new Date(Date.now() + 30 * 60 * 1000).toISOString(); // 30 mins
  const later = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(); // 2 hrs

  expect(canCancelWithTime(future)).toBe(false);
  expect(canCancelWithTime(later)).toBe(true);
});

// 4️⃣ Same doctor active booking
test("cannot book same doctor if active exists", () => {
  expect(canBookSameDoctor(true)).toBe(false);
  expect(canBookSameDoctor(false)).toBe(true);
});

// ⭐ Doctor can cancel anytime
test("doctor can cancel anytime", () => {
  expect(canDoctorCancel()).toBe(true);
});