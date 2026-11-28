const ALLOWED_TRANSITIONS = {
  Scheduled: "In Progress",
  "In Progress": "Completed",
  Completed: null,
};

function normalizeName(name = "") {
  return String(name).trim().replace(/\s+/g, " ").toLowerCase();
}

function normalizePhoneDigits(phone = "") {
  return String(phone).replace(/\D/g, "");
}

function parseSlotToMinutes(slot = "") {
  const match = String(slot).match(
    /^(\d{1,2}):(\d{2})\s*(AM|PM)\s*-\s*(\d{1,2}):(\d{2})\s*(AM|PM)$/i
  );
  if (!match) return null;

  const toMinutes = (hStr, mStr, period) => {
    let hour = Number(hStr) % 12;
    if (period.toUpperCase() === "PM") hour += 12;
    return hour * 60 + Number(mStr);
  };

  const start = toMinutes(match[1], match[2], match[3]);
  const end = toMinutes(match[4], match[5], match[6]);
  return end > start ? { start, end } : null;
}

function hasTimeConflict(existingList, targetDate, targetSlot) {
  const targetRange = parseSlotToMinutes(targetSlot);

  for (const appt of existingList) {
    if (appt.visit_date !== targetDate) continue;
    if (appt.status === "Completed") continue;

    if (appt.time_slot === targetSlot) return true;

    const existingRange = parseSlotToMinutes(appt.time_slot);
    if (
      targetRange &&
      existingRange &&
      targetRange.start < existingRange.end &&
      existingRange.start < targetRange.end
    ) {
      return true;
    }
  }

  return false;
}

module.exports = {
  ALLOWED_TRANSITIONS,
  normalizeName,
  normalizePhoneDigits,
  hasTimeConflict,
};