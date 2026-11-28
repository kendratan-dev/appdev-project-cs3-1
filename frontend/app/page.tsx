"use client";

import { useEffect, useState, useMemo, FormEvent, useCallback } from "react";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import Footer from "@/components/Footer";
import {
  estimateQueueWaitTimes,
  inferPriorityLevel,
  getConsultationDurationMinutes,
} from "@/lib/waitTimeEstimator";
import {
  Appointment,
  CIVIL_STATUS_OPTIONS,
  TIME_SLOTS,
  VISIT_REASONS,
  DEFAULT_TOMORROW_DATE,
  DEFAULT_MAX_DATE,
  DEFAULT_PATIENT_ID,
  cleanSpaces,
  formatFullName,
  formatStreetAddress,
  maskMobileInput,
  formatDateInput,
  calculateAge,
  getTomorrowAndMaxDates,
  suggestNextPatientId,
  hasTimeConflict,
  hasDuplicateActivePatient,
  hasDuplicateActiveMobile,
  hasDuplicateActivePatientId,
  validateNamePart,
  validatePatientName,
  validateAddressParts,
  validateBirthday,
  validateMobileNo,
  validatePatientId,
  validateVisitDate,
  validateCustomReason,
} from "@/lib/clinic";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type BookingStep = 1 | 2;

export default function BookVisitPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [bookingStep, setBookingStep] = useState<BookingStep>(1);

  const [firstName, setFirstName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [lastName, setLastName] = useState("");
  const [purok, setPurok] = useState("");
  const [street, setStreet] = useState("");
  const [barangay, setBarangay] = useState("");
  const [municipality, setMunicipality] = useState("");
  const [birthday, setBirthday] = useState("");
  const [civilStatus, setCivilStatus] = useState(CIVIL_STATUS_OPTIONS[0]);
  const [parentName, setParentName] = useState("");
  const [parentMobile, setParentMobile] = useState("");
  const [mobileNo, setMobileNo] = useState("");
  const [patientIdInput, setPatientIdInput] = useState(DEFAULT_PATIENT_ID);
  const [idManuallyEdited, setIdManuallyEdited] = useState(false);

  const [visitDate, setVisitDate] = useState(DEFAULT_TOMORROW_DATE);
  const [selectedSlot, setSelectedSlot] = useState(TIME_SLOTS[0]);
  const [selectedReason, setSelectedReason] = useState(VISIT_REASONS[0]);
  const [customReason, setCustomReason] = useState("");

  const [todayMaxBirthDate, setTodayMaxBirthDate] = useState("");
  const [minDate, setMinDate] = useState(DEFAULT_TOMORROW_DATE);
  const [maxDate, setMaxDate] = useState(DEFAULT_MAX_DATE);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{
    type: "error" | "success";
    title: string;
    text: string;
  } | null>(null);

  const fullPatientName = useMemo(
    () => formatFullName(firstName, middleName, lastName),
    [firstName, middleName, lastName]
  );
  const formattedAddress = useMemo(
    () => formatStreetAddress(purok, street, barangay, municipality),
    [purok, street, barangay, municipality]
  );
  const computedAge = useMemo(() => calculateAge(birthday), [birthday]);
  const isMinor = computedAge !== null && computedAge < 18;
  const isOtherReason = selectedReason === "Other Specify";

  const suggestedPatientId = useMemo(
    () => suggestNextPatientId(appointments, visitDate),
    [appointments, visitDate]
  );
  const patientId = idManuallyEdited ? patientIdInput : suggestedPatientId;

  const bookedSlotsForDate = useMemo(() => {
    const booked = new Set<string>();
    for (const slot of TIME_SLOTS) {
      if (hasTimeConflict(appointments, visitDate, slot)) {
        booked.add(slot);
      }
    }
    return booked;
  }, [appointments, visitDate]);

  const timeSlot = useMemo(() => {
    if (!bookedSlotsForDate.has(selectedSlot)) {
      return selectedSlot;
    }
    return TIME_SLOTS.find((slot) => !bookedSlotsForDate.has(slot)) ?? selectedSlot;
  }, [bookedSlotsForDate, selectedSlot]);

  // Smart Queue Wait-Time & Priority Estimator preview for the selected visit date/slot
  const bookingWaitPreview = useMemo(() => {
    const sameDateAppointments = appointments.filter(
      (appt) => appt.visit_date === visitDate
    );
    const enriched = estimateQueueWaitTimes(sameDateAppointments);
    const activeCount = enriched.filter(
      (item) => item.status === "Scheduled" || item.status === "In Progress"
    ).length;
    const totalEstimatedMinutes = enriched
      .filter((item) => item.status === "Scheduled" || item.status === "In Progress")
      .reduce(
        (sum, item) => sum + getConsultationDurationMinutes(item.visit_type),
        0
      );

    const reasonText = isOtherReason ? customReason : selectedReason;
    const explicitPriority =
      isMinor || (computedAge !== null && computedAge >= 60)
        ? "Priority"
        : undefined;
    const priorityLabel = inferPriorityLevel(reasonText, explicitPriority);

    return {
      priorityLabel,
      activeCount,
      estimatedWaitMinutes: totalEstimatedMinutes,
    };
  }, [
    appointments,
    visitDate,
    isOtherReason,
    customReason,
    selectedReason,
    isMinor,
    computedAge,
  ]);

  const loadAppointments = useCallback(async (): Promise<Appointment[]> => {
    const { data, error } = await supabase
      .from("appointments")
      .select("*")
      .order("created_at", { ascending: true });

    if (error) {
      return [];
    }

    const list = (data as Appointment[]) || [];
    setAppointments(list);
    return list;
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      const { data, error } = await supabase
        .from("appointments")
        .select("*")
        .order("created_at", { ascending: true });

      if (cancelled) return;

      const { tomorrow, max } = getTomorrowAndMaxDates();
      setTodayMaxBirthDate(formatDateInput(new Date()));
      setMinDate(tomorrow);
      setMaxDate(max);
      setVisitDate(tomorrow);

      if (!error) {
        setAppointments((data as Appointment[]) || []);
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!message || message.type !== "success") return;
    const timer = window.setTimeout(() => {
      setMessage(null);
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [message]);

  function validateStepOne(): boolean {
    const firstErr = validateNamePart(firstName, "first name", true);
    if (firstErr) {
      setMessage({ type: "error", title: "Invalid First Name", text: firstErr });
      return false;
    }

    const middleErr = validateNamePart(middleName, "middle name", false);
    if (middleErr) {
      setMessage({ type: "error", title: "Invalid Middle Name", text: middleErr });
      return false;
    }

    const lastErr = validateNamePart(lastName, "last name", true);
    if (lastErr) {
      setMessage({ type: "error", title: "Invalid Last Name", text: lastErr });
      return false;
    }

    const addrErr = validateAddressParts(purok, street, barangay, municipality);
    if (addrErr) {
      setMessage({ type: "error", title: "Invalid Address", text: addrErr });
      return false;
    }

    const birthdayError = validateBirthday(birthday);
    if (birthdayError || computedAge === null) {
      setMessage({
        type: "error",
        title: "Invalid Birthday",
        text: birthdayError || "Please enter a valid birthday.",
      });
      return false;
    }

    if (isMinor) {
      const parentNameError = validatePatientName(parentName, "parent or guardian name");
      if (parentNameError) {
        setMessage({
          type: "error",
          title: "Parent / Guardian Details Required",
          text: parentNameError,
        });
        return false;
      }

      const parentMobileError = validateMobileNo(
        parentMobile,
        "Parent / Guardian contact number"
      );
      if (parentMobileError) {
        setMessage({
          type: "error",
          title: "Invalid Parent / Guardian Contact",
          text: parentMobileError,
        });
        return false;
      }
    }

    const mobileError = validateMobileNo(mobileNo);
    if (mobileError) {
      setMessage({ type: "error", title: "Invalid Mobile Number", text: mobileError });
      return false;
    }

    const patientIdError = validatePatientId(patientId);
    if (patientIdError) {
      setMessage({ type: "error", title: "Invalid Patient ID", text: patientIdError });
      return false;
    }

    return true;
  }

  function handleNextStep() {
    setMessage(null);
    if (validateStepOne()) {
      setBookingStep(2);
    }
  }

  async function handleBooking(e: FormEvent) {
    e.preventDefault();
    setMessage(null);

    if (!validateStepOne()) {
      setBookingStep(1);
      return;
    }

    const dateError = validateVisitDate(visitDate, minDate, maxDate);
    if (dateError) {
      setMessage({ type: "error", title: "Invalid Visit Date", text: dateError });
      return;
    }

    if (bookedSlotsForDate.size === TIME_SLOTS.length) {
      setMessage({
        type: "error",
        title: "Date Fully Booked",
        text: "All consultation time slots for this date are already booked. Please choose another date.",
      });
      return;
    }

    let finalReason = selectedReason;
    if (isOtherReason) {
      const reasonError = validateCustomReason(customReason);
      if (reasonError) {
        setMessage({ type: "error", title: "Invalid Visit Reason", text: reasonError });
        return;
      }
      finalReason = `Other: ${cleanSpaces(customReason)}`;
    }

    setSubmitting(true);

    const cleanName = fullPatientName;
    const cleanAddress = formattedAddress;
    const cleanParentName = isMinor ? cleanSpaces(parentName) : null;
    const cleanParentMobile = isMinor ? parentMobile.trim() : null;
    const formattedMobile = mobileNo.trim();
    const formattedPatientId = patientId.trim().toUpperCase();
    const latestAppointments = await loadAppointments();

    if (hasDuplicateActivePatient(latestAppointments, cleanName)) {
      setSubmitting(false);
      setBookingStep(1);
      setMessage({
        type: "error",
        title: "Duplicate Active Booking",
        text: "An active appointment already exists for this patient name. A new booking is only allowed after the current visit is completed.",
      });
      return;
    }

    if (hasDuplicateActiveMobile(latestAppointments, formattedMobile)) {
      setSubmitting(false);
      setBookingStep(1);
      setMessage({
        type: "error",
        title: "Duplicate Mobile Number",
        text: "This mobile number is already linked to an active appointment.",
      });
      return;
    }

    if (hasDuplicateActivePatientId(latestAppointments, formattedPatientId)) {
      setSubmitting(false);
      setBookingStep(1);
      setMessage({
        type: "error",
        title: "Duplicate Patient ID",
        text: "This Patient ID is already assigned to an active appointment.",
      });
      return;
    }

    if (hasTimeConflict(latestAppointments, visitDate, timeSlot)) {
      setSubmitting(false);
      setMessage({
        type: "error",
        title: "Time Slot Conflict",
        text: "This date and time slot is already booked. Please choose another time slot or date.",
      });
      return;
    }

    const { error } = await supabase.from("appointments").insert([
      {
        patient_name: cleanName,
        address: cleanAddress,
        birthday,
        age: computedAge,
        civil_status: civilStatus,
        parent_name: cleanParentName,
        parent_mobile: cleanParentMobile,
        mobile_no: formattedMobile,
        patient_id: formattedPatientId,
        contact_or_id: `${formattedMobile} | ${formattedPatientId}`,
        visit_date: visitDate,
        time_slot: timeSlot,
        reason: finalReason,
        status: "Scheduled",
      },
    ]);

    setSubmitting(false);

    if (error) {
      setMessage({
        type: "error",
        title: "Booking Failed",
        text: error.message,
      });
      return;
    }

    await loadAppointments();
    setFirstName("");
    setMiddleName("");
    setLastName("");
    setPurok("");
    setStreet("");
    setBarangay("");
    setMunicipality("");
    setBirthday("");
    setCivilStatus(CIVIL_STATUS_OPTIONS[0]);
    setParentName("");
    setParentMobile("");
    setMobileNo("");
    setIdManuallyEdited(false);
    setPatientIdInput(DEFAULT_PATIENT_ID);
    setSelectedReason(VISIT_REASONS[0]);
    setCustomReason("");
    setBookingStep(1);
    setMessage({
      type: "success",
      title: "Appointment Confirmed — Scheduled",
      text: `${cleanName} (${formattedPatientId}) booked for ${visitDate} at ${timeSlot} — ${finalReason}.`,
    });
  }

  const inputClass =
    "w-full rounded-xl border border-[#F5D5E2] bg-[#FFF7FA]/70 px-3.5 py-2.5 text-base text-[#2B1422] placeholder:text-[#A97B8F] focus:bg-white focus:outline-none focus:border-[#C22567] focus:ring-2 focus:ring-[#C22567]/15 transition";
  const readonlyClass =
    "w-full rounded-xl border border-[#F5D5E2] bg-[#FFEBF2]/75 px-3.5 py-2.5 text-base font-medium text-[#4A2037] tabular-nums cursor-default";
  const labelClass =
    "block text-xs font-semibold uppercase tracking-[0.08em] text-[#7D4960] mb-1.5";

  return (
    <main className="min-h-screen flex flex-col text-base">
      <div className="flex-1 py-7 sm:py-9 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto space-y-5">
          <div className="rounded-2xl border border-[#F5D5E2] bg-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C22567]">
                Kalinga Queue · Book Visit
              </p>
              <h1
                style={{ fontFamily: "var(--font-display)" }}
                className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#2B1422] mt-0.5"
              >
                Book a Visit
              </h1>
              <p className="text-sm sm:text-base text-[#6D3F54] mt-1">
                Fill out patient details and choose an available consultation date and time slot.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0 tabular-nums">
              <div className="rounded-xl border border-[#F5D5E2] bg-[#FFF7FA] px-3.5 py-2">
                <span className="text-[#8E5A71] block text-[11px] uppercase tracking-wider font-semibold">
                  Clinic Hours
                </span>
                <span className="text-sm font-semibold text-[#2B1422]">09:00 AM – 02:00 PM</span>
              </div>
              <div className="rounded-xl border border-[#F5D5E2] bg-[#FFEBF2] px-3.5 py-2">
                <span className="text-[#8A1B4A] block text-[11px] uppercase tracking-wider font-semibold">
                  Patient ID
                </span>
                <span className="text-sm font-mono font-semibold text-[#2B1422]">
                  {patientId.trim().toUpperCase() || DEFAULT_PATIENT_ID}
                </span>
              </div>
            </div>
          </div>

          {message && (
            <div
              role="status"
              className={`rounded-2xl px-4 py-3.5 text-sm sm:text-base border flex items-start justify-between gap-4 ${
                message.type === "error"
                  ? "bg-rose-50 border-rose-200 text-rose-950"
                  : "bg-emerald-50/90 border-emerald-200 text-emerald-950"
              }`}
            >
              <div className="space-y-1">
                <p className="font-semibold">{message.title}</p>
                <p className="opacity-90">{message.text}</p>
                {message.type === "success" && (
                  <div className="pt-0.5">
                    <Link
                      href="/queue"
                      className="inline-block text-sm font-semibold text-[#C22567] underline underline-offset-4"
                    >
                      View in Live Queue →
                    </Link>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMessage(null)}
                className="text-sm font-medium opacity-65 hover:opacity-100 shrink-0 cursor-pointer"
              >
                Close
              </button>
            </div>
          )}

          <section className="rounded-2xl border border-[#F5D5E2] bg-white p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#FFEBF2] pb-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBookingStep(1)}
                  className={`px-4 py-2 rounded-full text-sm font-semibold transition cursor-pointer ${
                    bookingStep === 1
                      ? "bg-[#2B1422] text-[#FFF7FA]"
                      : "bg-[#FFEBF2] text-[#6D3F54] hover:text-[#2B1422]"
                  }`}
                >
                  1. Personal Info
                </button>
                <button
                  type="button"
                  onClick={handleNextStep}
                  className={`px-4 py-2 rounded-full text-sm font-semibold transition cursor-pointer ${
                    bookingStep === 2
                      ? "bg-[#2B1422] text-[#FFF7FA]"
                      : "bg-[#FFEBF2] text-[#6D3F54] hover:text-[#2B1422]"
                  }`}
                >
                  2. Visit Schedule
                </button>
              </div>
              <span className="text-sm font-medium text-[#8E5A71] tabular-nums">
                Step {bookingStep} of 2
              </span>
            </div>

            <form onSubmit={handleBooking} className="space-y-4">
              {bookingStep === 1 ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-semibold text-[#2B1422]">
                      Personal Information
                    </h2>
                    {computedAge !== null && (
                      <span
                        className={`text-xs sm:text-sm font-semibold px-3 py-1 rounded-full tabular-nums ${
                          isMinor
                            ? "bg-amber-100 text-amber-900"
                            : "bg-[#FFEBF2] text-[#8A1B4A]"
                        }`}
                      >
                        Age {computedAge} {isMinor ? "· Minor" : ""}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label className={labelClass}>First Name</label>
                      <input
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Juan"
                        className={inputClass}
                        required
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Middle Name</label>
                      <input
                        type="text"
                        value={middleName}
                        onChange={(e) => setMiddleName(e.target.value)}
                        placeholder="Reyes"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Last Name</label>
                      <input
                        type="text"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Dela Cruz"
                        className={inputClass}
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
                    <div>
                      <label className={labelClass}>Purok</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={purok}
                        onChange={(e) => setPurok(e.target.value.replace(/\D/g, ""))}
                        placeholder="2"
                        className={`${inputClass} tabular-nums`}
                        required
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Street</label>
                      <input
                        type="text"
                        value={street}
                        onChange={(e) => setStreet(e.target.value)}
                        placeholder="Mabini"
                        className={inputClass}
                        required
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Barangay</label>
                      <input
                        type="text"
                        value={barangay}
                        onChange={(e) => setBarangay(e.target.value)}
                        placeholder="San Julian"
                        className={inputClass}
                        required
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Municipality</label>
                      <input
                        type="text"
                        value={municipality}
                        onChange={(e) => setMunicipality(e.target.value)}
                        placeholder="Irosin"
                        className={inputClass}
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className={labelClass}>Generated Address</label>
                    <input
                      type="text"
                      readOnly
                      value={formattedAddress || "—"}
                      className={readonlyClass}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label className={labelClass}>Birthday</label>
                      <input
                        type="date"
                        max={todayMaxBirthDate || undefined}
                        value={birthday}
                        onChange={(e) => setBirthday(e.target.value)}
                        className={`${inputClass} tabular-nums`}
                        required
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Generated Age</label>
                      <input
                        type="text"
                        readOnly
                        value={
                          computedAge !== null
                            ? `${computedAge} ${computedAge === 1 ? "year old" : "years old"}`
                            : "—"
                        }
                        className={readonlyClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Civil Status</label>
                      <select
                        value={civilStatus}
                        onChange={(e) => setCivilStatus(e.target.value)}
                        className={inputClass}
                      >
                        {CIVIL_STATUS_OPTIONS.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {isMinor && (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <p className="sm:col-span-2 text-xs font-semibold uppercase tracking-[0.08em] text-amber-900">
                        Parent or Guardian Required (Minor)
                      </p>
                      <div>
                        <label className={labelClass}>Parent / Guardian Complete Name</label>
                        <input
                          type="text"
                          value={parentName}
                          onChange={(e) => setParentName(e.target.value)}
                          placeholder="Maria Dela Cruz"
                          className={`${inputClass} bg-white`}
                          required
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Parent / Guardian Mobile No.</label>
                        <input
                          type="tel"
                          value={parentMobile}
                          onChange={(e) => setParentMobile(maskMobileInput(e.target.value))}
                          placeholder="09xx-xxxx-xxx"
                          maxLength={13}
                          className={`${inputClass} bg-white tabular-nums`}
                          required
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className={labelClass}>Mobile No.</label>
                      <input
                        type="tel"
                        value={mobileNo}
                        onChange={(e) => setMobileNo(maskMobileInput(e.target.value))}
                        placeholder="09xx-xxxx-xxx"
                        maxLength={13}
                        className={`${inputClass} tabular-nums`}
                        required
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Patient ID</label>
                      <input
                        type="text"
                        value={patientId}
                        onChange={(e) => {
                          setIdManuallyEdited(true);
                          setPatientIdInput(e.target.value);
                        }}
                        placeholder="PT-2026-11-001"
                        className={`${inputClass} uppercase font-mono`}
                        required
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={handleNextStep}
                      className="w-full sm:w-auto rounded-xl bg-[#2B1422] hover:bg-[#431F35] text-[#FFF7FA] text-sm sm:text-base font-semibold px-6 py-2.5 transition cursor-pointer"
                    >
                      Continue to Visit Schedule →
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-xl border border-[#F5D5E2] bg-[#FFF7FA] px-4 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-base font-semibold text-[#2B1422] truncate">
                        {fullPatientName || "Patient"}
                      </p>
                      <p className="text-xs sm:text-sm text-[#7D4960] font-mono tabular-nums">
                        {patientId.trim().toUpperCase()}
                        {computedAge !== null
                          ? ` · ${computedAge} ${computedAge < 2 ? "yr" : "yrs"}`
                          : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setBookingStep(1)}
                      className="text-sm font-semibold text-[#C22567] hover:text-[#A31C55] shrink-0 cursor-pointer"
                    >
                      Edit Info
                    </button>
                  </div>

                  <div className="rounded-xl border border-[#F5D5E2] bg-[#FFEBF2]/60 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#4A2037] tabular-nums">
                    <span>
                      <strong>Smart Queue Estimate:</strong>{" "}
                      {bookingWaitPreview.activeCount === 0
                        ? "Minimal wait (~0 min est.)"
                        : `~${bookingWaitPreview.estimatedWaitMinutes} min est. across ${bookingWaitPreview.activeCount} active visit(s)`}
                    </span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-[#8A1B4A] border border-[#F5D5E2]">
                      Priority: {bookingWaitPreview.priorityLabel}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className={labelClass}>Visit Date</label>
                      <input
                        type="date"
                        min={minDate}
                        max={maxDate}
                        value={visitDate}
                        onChange={(e) => setVisitDate(e.target.value)}
                        className={`${inputClass} tabular-nums`}
                        required
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Reason for Visit</label>
                      <select
                        value={selectedReason}
                        onChange={(e) => setSelectedReason(e.target.value)}
                        className={inputClass}
                      >
                        {VISIT_REASONS.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className={`${labelClass} mb-0`}>Time Slot</label>
                      <span className="text-xs sm:text-sm text-[#7D4960] tabular-nums">
                        {TIME_SLOTS.length - bookedSlotsForDate.size} of {TIME_SLOTS.length} open
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {TIME_SLOTS.map((slot) => {
                        const isBooked = bookedSlotsForDate.has(slot);
                        const isSelected = timeSlot === slot && !isBooked;
                        return (
                          <button
                            key={slot}
                            type="button"
                            disabled={isBooked}
                            onClick={() => setSelectedSlot(slot)}
                            className={`px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-medium text-left tabular-nums flex items-center justify-between transition ${
                              isBooked
                                ? "border-[#F5D5E2]/60 bg-[#FFF7FA]/50 text-[#B890A2] cursor-not-allowed line-through"
                                : isSelected
                                ? "border-[#C22567] bg-[#C22567] text-white cursor-pointer"
                                : "border-[#F5D5E2] bg-white text-[#2B1422] hover:border-[#C22567]/60 hover:bg-[#FFF7FA] cursor-pointer"
                            }`}
                          >
                            <span>{slot}</span>
                            {isBooked && (
                              <span className="text-[11px] font-semibold uppercase tracking-wider no-underline text-[#B890A2]">
                                Booked
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {isOtherReason && (
                    <div>
                      <label className={labelClass}>Specify Reason</label>
                      <textarea
                        rows={2}
                        value={customReason}
                        onChange={(e) => setCustomReason(e.target.value)}
                        placeholder="Pre-employment physical exam"
                        className={inputClass}
                        required
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setBookingStep(1)}
                      className="px-4 py-2.5 rounded-xl border border-[#F5D5E2] text-sm font-semibold text-[#6D3F54] hover:bg-[#FFF7FA] transition cursor-pointer"
                    >
                      ← Back
                    </button>
                    <button
                      type="submit"
                      disabled={submitting || bookedSlotsForDate.size === TIME_SLOTS.length}
                      className="w-full sm:w-auto rounded-xl bg-[#C22567] hover:bg-[#A31C55] disabled:opacity-50 text-white text-sm sm:text-base font-semibold px-6 py-2.5 transition cursor-pointer"
                    >
                      {submitting ? "Checking Slot & Saving..." : "Confirm Appointment"}
                    </button>
                  </div>
                </div>
              )}
            </form>
          </section>
        </div>
      </div>

      <Footer />
    </main>
  );
}