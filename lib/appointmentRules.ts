// lib/appointmentRules.ts

// 1️⃣ Cannot book already booked slot
export function canBookSlot(isBooked: boolean): boolean {
  return !isBooked;
}

// 2️⃣ Cannot cancel done/cancelled (for patient)
export function canPatientCancel(status: string): boolean {
  return status === "active";
}

// 3️⃣ Cannot cancel if < 1 hour left
export function canCancelWithTime(startTime: string): boolean {
  const now = new Date();
  const slotTime = new Date(startTime);

  const diffMs = slotTime.getTime() - now.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);

  return diffHours >= 1;
}

// 4️⃣ Cannot book same doctor if active exists
export function canBookSameDoctor(hasActive: boolean): boolean {
  return !hasActive;
}

// ⭐ Bonus (doctor rule)
export function canDoctorCancel(): boolean {
  return true;
}