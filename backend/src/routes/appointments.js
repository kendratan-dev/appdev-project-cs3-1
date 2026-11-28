const express = require("express");
const supabase = require("../config/supabase");
const {
  ALLOWED_TRANSITIONS,
  normalizeName,
  normalizePhoneDigits,
  hasTimeConflict,
} = require("../utils/clinicRules");

const router = express.Router();

// GET /api/appointments
router.get("/", async (req, res) => {
  const { data, error } = await supabase
    .from("appointments")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) {
    return res.status(500).json({ message: error.message });
  }

  return res.json(data || []);
});

// POST /api/appointments
router.post("/", async (req, res) => {
  const payload = req.body || {};
  const patientName = String(payload.patient_name || "").trim();
  const visitDate = String(payload.visit_date || "").trim();
  const timeSlot = String(payload.time_slot || "").trim();
  const reason = String(payload.reason || "").trim();
  const mobileNo = String(payload.mobile_no || "").trim();
  const patientId = String(payload.patient_id || "").trim().toUpperCase();

  if (!patientName || !visitDate || !timeSlot || !reason || !mobileNo || !patientId) {
    return res.status(400).json({ message: "Missing required appointment fields." });
  }

  const { data: existingList, error: fetchError } = await supabase
    .from("appointments")
    .select("*");

  if (fetchError) {
    return res.status(500).json({ message: fetchError.message });
  }

  const list = existingList || [];
  const activeList = list.filter((appt) => appt.status !== "Completed");

  if (activeList.some((appt) => normalizeName(appt.patient_name) === normalizeName(patientName))) {
    return res.status(409).json({
      message:
        "An active appointment already exists for this patient name. A new booking is only allowed after the current visit is completed.",
    });
  }

  const targetDigits = normalizePhoneDigits(mobileNo);
  if (
    targetDigits &&
    activeList.some(
      (appt) => normalizePhoneDigits(appt.mobile_no || appt.contact_or_id || "") === targetDigits
    )
  ) {
    return res.status(409).json({
      message: "This mobile number is already linked to an active appointment.",
    });
  }

  if (
    activeList.some(
      (appt) => String(appt.patient_id || "").trim().toUpperCase() === patientId
    )
  ) {
    return res.status(409).json({
      message: "This Patient ID is already assigned to an active appointment.",
    });
  }

  if (hasTimeConflict(list, visitDate, timeSlot)) {
    return res.status(409).json({
      message:
        "This date and time slot is already booked. Please choose another time slot or date.",
    });
  }

  const { data, error } = await supabase
    .from("appointments")
    .insert([
      {
        patient_name: patientName,
        address: payload.address || null,
        birthday: payload.birthday || null,
        age: typeof payload.age === "number" ? payload.age : null,
        civil_status: payload.civil_status || null,
        parent_name: payload.parent_name || null,
        parent_mobile: payload.parent_mobile || null,
        mobile_no: mobileNo,
        patient_id: patientId,
        contact_or_id: `${mobileNo} | ${patientId}`,
        visit_date: visitDate,
        time_slot: timeSlot,
        reason,
        status: "Scheduled",
      },
    ])
    .select()
    .single();

  if (error) {
    return res.status(500).json({ message: error.message });
  }

  return res.status(201).json(data);
});

// PATCH /api/appointments/:id/status
router.patch("/:id/status", async (req, res) => {
  const { id } = req.params;
  const requestedStatus = req.body?.status;

  const { data: current, error: getError } = await supabase
    .from("appointments")
    .select("*")
    .eq("id", id)
    .single();

  if (getError || !current) {
    return res.status(404).json({ message: "Appointment not found." });
  }

  const expectedNext = ALLOWED_TRANSITIONS[current.status];
  const nextStatus = requestedStatus || expectedNext;

  if (!expectedNext || nextStatus !== expectedNext) {
    return res.status(400).json({
      message: `Invalid status transition from "${current.status}" to "${nextStatus}".`,
    });
  }

  const { data, error } = await supabase
    .from("appointments")
    .update({ status: nextStatus })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return res.status(500).json({ message: error.message });
  }

  return res.json(data);
});

// DELETE /api/appointments/:id
router.delete("/:id", async (req, res) => {
  const { id } = req.params;

  const { error } = await supabase.from("appointments").delete().eq("id", id);

  if (error) {
    return res.status(500).json({ message: error.message });
  }

  return res.json({ deleted: true, id });
});

module.exports = router;