export type VisitStatus = "Scheduled" | "In Progress" | "Completed";

export interface Appointment {
  id: string;
  patient_name: string;
  address: string | null;
  birthday: string | null;
  age: number | null;
  civil_status: string | null;
  parent_name: string | null;
  parent_mobile: string | null;
  mobile_no: string | null;
  patient_id: string | null;
  contact_or_id?: string | null;
  visit_date: string;
  time_slot: string;
  reason: string;
  status: VisitStatus;
  created_at: string;
}

export const NEXT_STATUS: Record<VisitStatus, VisitStatus | null> = {
  Scheduled: "In Progress",
  "In Progress": "Completed",
  Completed: null,
};

export const ACTION_LABELS: Record<VisitStatus, string | null> = {
  Scheduled: "Start Consultation",
  "In Progress": "Complete Visit",
  Completed: null,
};

export const STATUS_BADGE_STYLES: Record<VisitStatus, string> = {
  Scheduled: "bg-[#FFF1F5] text-[#7A294B] border-[#F4C7D8]",
  "In Progress": "bg-[#FFE0EE] text-[#9E1650] border-[#F29EC2]",
  Completed: "bg-[#2B1422] text-[#FFF7FA] border-[#2B1422]",
};

export const CIVIL_STATUS_OPTIONS = [
  "Single",
  "Married",
  "Widowed",
  "Separated",
];

export const TIME_SLOTS = [
  "09:00 AM - 09:30 AM",
  "09:30 AM - 10:00 AM",
  "10:00 AM - 10:30 AM",
  "01:00 PM - 01:30 PM",
  "01:30 PM - 02:00 PM",
];

export const VISIT_REASONS = [
  "Medical Clearance",
  "General Checkup / Consultation",
  "Fever, Cough, or Cold",
  "Headache / Body Pain",
  "Dental Consultation",
  "First Aid / Wound Care",
  "Blood Pressure / Vital Signs Check",
  "Follow-up Checkup",
  "Other Specify",
];

export const DEFAULT_TOMORROW_DATE = "2026-11-29";
export const DEFAULT_MAX_DATE = "2027-11-29";
export const DEFAULT_PATIENT_ID = "PT-2026-11-001";

export function cleanSpaces(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export function formatFullName(
  firstName: string,
  middleName: string,
  lastName: string
): string {
  const f = cleanSpaces(firstName);
  const m = cleanSpaces(middleName);
  const l = cleanSpaces(lastName);
  return [f, m, l].filter(Boolean).join(" ");
}

export function formatStreetAddress(
  purok: string,
  street: string,
  barangay = "",
  municipality = ""
): string {
  const p = purok.replace(/\D/g, "");
  const s = cleanSpaces(street);
  const b = cleanSpaces(barangay);
  const m = cleanSpaces(municipality);

  const formattedPurok = p ? `Purok ${p}` : "";
  const formattedStreet = s
    ? /\b(street|st\.?)$/i.test(s)
      ? s
      : `${s} Street`
    : "";
  const formattedBarangay = b
    ? /^(brgy\.?|barangay)\b/i.test(b)
      ? b
      : `Brgy. ${b}`
    : "";
  const formattedMunicipality = m
    ? /\bsorsogon$/i.test(m)
      ? m
      : `${m}, Sorsogon`
    : "";

  return [
    formattedPurok,
    formattedStreet,
    formattedBarangay,
    formattedMunicipality,
  ]
    .filter(Boolean)
    .join(", ");
}

export function normalizeName(name: string): string {
  return cleanSpaces(name).toLowerCase();
}

export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/\D/g, "");
}

export function maskMobileInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 4) return digits;
  if (digits.length <= 8) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  return `${digits.slice(0, 4)}-${digits.slice(4, 8)}-${digits.slice(8)}`;
}

export function formatDateInput(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function calculateAge(birthdayStr: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthdayStr)) return null;
  const [year, month, day] = birthdayStr.split("-").map(Number);
  const birthDate = new Date(year, month - 1, day);
  if (Number.isNaN(birthDate.getTime())) return null;

  const today = new Date();
  if (birthDate > today) return null;

  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getDate() < birthDate.getDate())
  ) {
    age--;
  }
  return age >= 0 && age <= 130 ? age : null;
}

export function getTomorrowAndMaxDates(): { tomorrow: string; max: string } {
  const now = new Date();
  const tomorrowDate = new Date(now);
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);

  const maxDateObj = new Date(tomorrowDate);
  maxDateObj.setFullYear(maxDateObj.getFullYear() + 1);

  const tomorrowStr = formatDateInput(tomorrowDate);
  const maxStr = formatDateInput(maxDateObj);

  return {
    tomorrow:
      tomorrowStr > DEFAULT_TOMORROW_DATE ? tomorrowStr : DEFAULT_TOMORROW_DATE,
    max: maxStr > DEFAULT_MAX_DATE ? maxStr : DEFAULT_MAX_DATE,
  };
}

export function suggestNextPatientId(
  existingList: Appointment[],
  visitDate: string
): string {
  const parts = visitDate.split("-");
  const year = parts[0] && /^\d{4}$/.test(parts[0]) ? parts[0] : "2026";
  const month = parts[1] && /^\d{2}$/.test(parts[1]) ? parts[1] : "11";
  const prefix = `PT-${year}-${month}-`;

  let maxSeq = 0;
  for (const appt of existingList) {
    const id = (appt.patient_id || "").trim().toUpperCase();
    if (id.startsWith(prefix)) {
      const tail = id.slice(prefix.length);
      const numMatch = tail.match(/^0*(\d+)$/);
      if (numMatch) {
        const num = Number(numMatch[1]);
        if (num > maxSeq) maxSeq = num;
      }
    }
  }

  const nextSeq = String(maxSeq + 1).padStart(3, "0");
  return `${prefix}${nextSeq}`;
}

export function parseSlotToMinutes(
  slot: string
): { start: number; end: number } | null {
  const match = slot.match(
    /^(\d{1,2}):(\d{2})\s*(AM|PM)\s*-\s*(\d{1,2}):(\d{2})\s*(AM|PM)$/i
  );
  if (!match) return null;

  const toMinutes = (hStr: string, mStr: string, period: string) => {
    let hour = Number(hStr) % 12;
    if (period.toUpperCase() === "PM") hour += 12;
    return hour * 60 + Number(mStr);
  };

  const start = toMinutes(match[1], match[2], match[3]);
  const end = toMinutes(match[4], match[5], match[6]);
  if (end <= start) return null;
  return { start, end };
}

export function hasTimeConflict(
  existingList: Appointment[],
  targetDate: string,
  targetSlot: string
): boolean {
  const targetRange = parseSlotToMinutes(targetSlot);

  for (const appt of existingList) {
    if (appt.visit_date !== targetDate) continue;
    if (appt.status === "Completed") continue;

    if (appt.time_slot === targetSlot) {
      return true;
    }

    const existingRange = parseSlotToMinutes(appt.time_slot);
    if (targetRange && existingRange) {
      if (
        targetRange.start < existingRange.end &&
        existingRange.start < targetRange.end
      ) {
        return true;
      }
    }
  }

  return false;
}

export function hasDuplicateActivePatient(
  existingList: Appointment[],
  targetName: string
): boolean {
  const normalizedTarget = normalizeName(targetName);

  for (const appt of existingList) {
    if (appt.status === "Completed") continue;
    if (normalizeName(appt.patient_name) === normalizedTarget) {
      return true;
    }
  }

  return false;
}

export function hasDuplicateActiveMobile(
  existingList: Appointment[],
  targetMobile: string
): boolean {
  const targetDigits = normalizePhoneDigits(targetMobile);

  for (const appt of existingList) {
    if (appt.status === "Completed") continue;
    const existingDigits = normalizePhoneDigits(
      appt.mobile_no || appt.contact_or_id || ""
    );
    if (existingDigits && existingDigits === targetDigits) {
      return true;
    }
  }

  return false;
}

export function hasDuplicateActivePatientId(
  existingList: Appointment[],
  targetId: string
): boolean {
  const cleanTarget = targetId.trim().toUpperCase();

  for (const appt of existingList) {
    if (appt.status === "Completed") continue;
    if ((appt.patient_id || "").trim().toUpperCase() === cleanTarget) {
      return true;
    }
  }

  return false;
}

export function validateNamePart(
  value: string,
  label: string,
  required = true
): string | null {
  const cleaned = cleanSpaces(value);
  if (!cleaned) {
    return required ? `Please enter the ${label}.` : null;
  }
  if (
    !/^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ .'-]*[A-Za-zÀ-ÖØ-öø-ÿ.]$/.test(cleaned) &&
    !/^[A-Za-zÀ-ÖØ-öø-ÿ]{2,}$/.test(cleaned)
  ) {
    return `Enter a valid ${label} using letters only.`;
  }
  if (/^(.)\1+$/.test(cleaned.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g, ""))) {
    return `Please enter a valid ${label}.`;
  }
  return null;
}

export function validatePatientName(
  name: string,
  label = "full name"
): string | null {
  const cleaned = cleanSpaces(name);
  if (
    !/^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ .'-]*[A-Za-zÀ-ÖØ-öø-ÿ.]$/.test(cleaned)
  ) {
    return `Enter a valid ${label} using letters only, such as Juan Dela Cruz.`;
  }
  const parts = cleaned
    .split(" ")
    .filter((p) => p.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g, "").length >= 2);
  if (parts.length < 2) {
    return `Please enter both first and last name for ${label}, such as Maria Santos.`;
  }
  return null;
}

export function validateAddressParts(
  purok: string,
  street: string,
  barangay: string,
  municipality: string
): string | null {
  const p = purok.trim();
  const s = cleanSpaces(street);
  const b = cleanSpaces(barangay);
  const m = cleanSpaces(municipality);

  if (!/^\d+$/.test(p) || Number(p) <= 0) {
    return "Purok must be a positive number only (e.g., 2).";
  }

  if (!s || s.length < 2 || /^(.)\1+$/.test(s.replace(/\s/g, ""))) {
    return "Please enter a valid Street name (e.g., Mabini).";
  }

  if (!b || b.length < 2 || /^(.)\1+$/.test(b.replace(/\s/g, ""))) {
    return "Please enter a valid Barangay (e.g., San Julian).";
  }

  if (!m || m.length < 2 || /^(.)\1+$/.test(m.replace(/\s/g, ""))) {
    return "Please enter a valid Municipality (e.g., Irosin).";
  }

  return null;
}

export function validateBirthday(birthdayStr: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthdayStr)) {
    return "Please select a valid birthday.";
  }
  const age = calculateAge(birthdayStr);
  if (age === null) {
    return "Birthday cannot be in the future.";
  }
  return null;
}

export function validateMobileNo(
  value: string,
  label = "Mobile number"
): string | null {
  const trimmed = value.trim();
  if (!/^09\d{2}-\d{4}-\d{3}$/.test(trimmed)) {
    return `${label} must follow the 09xx-xxxx-xxx format.`;
  }
  const digitsOnly = normalizePhoneDigits(trimmed);
  const subscriberDigits = digitsOnly.slice(2);
  if (
    /^(.)\1{8}$/.test(subscriberDigits) ||
    subscriberDigits === "123456789"
  ) {
    return `Please enter a valid, non-sequential ${label.toLowerCase()}.`;
  }
  return null;
}

export function validatePatientId(value: string): string | null {
  const cleaned = value.trim().toUpperCase();
  if (
    !/^PT-2026-(0[1-9]|1[0-2])-[A-Z0-9]{2,6}$/.test(cleaned) &&
    !/^PT-2026-[A-Z0-9-]{3,12}$/.test(cleaned)
  ) {
    return "Patient ID must start with PT-2026-, such as PT-2026-11-001.";
  }
  const afterYear = cleaned.replace(/^PT-2026-/, "").replace(/-/g, "");
  if (!/[1-9]/.test(afterYear) || /^(.)\1+$/.test(afterYear)) {
    return "Please enter a valid Patient ID with non-repeating digits.";
  }
  return null;
}

export function validateVisitDate(
  dateStr: string,
  minDate: string,
  maxDate: string
): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return "Please enter a valid date.";
  }
  const [yearStr, monthStr] = dateStr.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);

  if (year < 2026 || year > 2027) {
    return "Visit year must be 2026 or 2027.";
  }
  if (year === 2026 && month < 11) {
    return "Visit schedule starts in November 2026.";
  }
  if (dateStr < minDate) {
    return `Visit date cannot be earlier than ${minDate}.`;
  }
  if (dateStr > maxDate) {
    return `Visit date cannot be later than ${maxDate}.`;
  }
  return null;
}

export function validateCustomReason(reason: string): string | null {
  const cleaned = cleanSpaces(reason);
  if (cleaned.length < 8) {
    return "Please describe your specific reason in at least 8 characters.";
  }
  if (/^(.)\1+$/.test(cleaned.replace(/\s/g, ""))) {
    return "Please enter a valid reason for your visit.";
  }
  const words = cleaned
    .split(" ")
    .filter((w) => /[A-Za-z]{2,}/.test(w) && /[aeiouAEIOU]/.test(w));
  if (words.length < 2) {
    return "Please write a brief, clear reason with at least 2 words.";
  }
  return null;
}