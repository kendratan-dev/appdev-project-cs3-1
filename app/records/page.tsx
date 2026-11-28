"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import Footer from "@/components/Footer";
import {
  Appointment,
  VisitStatus,
  STATUS_BADGE_STYLES,
} from "@/lib/clinic";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type FilterOption = "All" | VisitStatus;

export default function VisitRecordsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<FilterOption>("All");
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchRecords() {
      const { data, error } = await supabase
        .from("appointments")
        .select("*")
        .order("created_at", { ascending: false });

      if (cancelled) return;
      if (error) {
        setFeedback({ type: "error", text: error.message });
      } else {
        setAppointments((data as Appointment[]) || []);
      }
      setLoading(false);
    }

    fetchRecords();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleDeleteRecord(appt: Appointment) {
    setDeletingId(appt.id);
    setFeedback(null);

    const { error } = await supabase
      .from("appointments")
      .delete()
      .eq("id", appt.id);

    setDeletingId(null);
    setConfirmDeleteId(null);

    if (error) {
      setFeedback({ type: "error", text: error.message });
      return;
    }

    setAppointments((prev) => prev.filter((item) => item.id !== appt.id));
    setFeedback({
      type: "success",
      text: `Deleted record for ${appt.patient_name}.`,
    });
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return appointments.filter((appt) => {
      const matchesStatus =
        statusFilter === "All" || appt.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;

      return (
        appt.patient_name.toLowerCase().includes(q) ||
        (appt.patient_id || "").toLowerCase().includes(q) ||
        (appt.address || "").toLowerCase().includes(q) ||
        appt.reason.toLowerCase().includes(q) ||
        (appt.mobile_no || "").toLowerCase().includes(q)
      );
    });
  }, [appointments, search, statusFilter]);

  return (
    <main className="min-h-screen flex flex-col text-base">
      <div className="flex-1 py-7 sm:py-9 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto space-y-5">
          <div className="rounded-2xl border border-[#F5D5E2] bg-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C22567]">
                Kalinga Queue · Visit Records
              </p>
              <h1
                style={{ fontFamily: "var(--font-display)" }}
                className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#2B1422] mt-0.5"
              >
                Visit Records
              </h1>
              <p className="text-sm sm:text-base text-[#6D3F54] mt-1">
                Search, filter, or remove scheduled, active, and completed patient visit records.
              </p>
            </div>

            <span className="text-xs sm:text-sm font-semibold text-[#2B1422] bg-[#FFEBF2] border border-[#F5D5E2] px-3.5 py-2 rounded-xl tabular-nums shrink-0">
              Showing {filtered.length} of {appointments.length} records
            </span>
          </div>

          {feedback && (
            <div
              role="status"
              className={`rounded-2xl px-4 py-3 text-sm sm:text-base border flex items-center justify-between gap-4 ${
                feedback.type === "error"
                  ? "bg-rose-50 border-rose-200 text-rose-950"
                  : "bg-emerald-50/90 border-emerald-200 text-emerald-950"
              }`}
            >
              <span className="font-medium">{feedback.text}</span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="text-sm font-medium opacity-70 hover:opacity-100 cursor-pointer"
              >
                Close
              </button>
            </div>
          )}

          <div className="rounded-2xl border border-[#F5D5E2] bg-white p-4 flex flex-col sm:flex-row gap-3 justify-between">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, Patient ID, address, or reason..."
              className="flex-1 rounded-xl border border-[#F5D5E2] bg-[#FFF7FA]/70 px-3.5 py-2 text-base text-[#2B1422] placeholder:text-[#A97B8F] focus:bg-white focus:outline-none focus:border-[#C22567] focus:ring-2 focus:ring-[#C22567]/15 transition"
            />

            <div className="flex items-center gap-1.5 flex-wrap">
              {(["All", "Scheduled", "In Progress", "Completed"] as FilterOption[]).map(
                (tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      setStatusFilter(tab);
                      setConfirmDeleteId(null);
                    }}
                    className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold transition cursor-pointer ${
                      statusFilter === tab
                        ? "bg-[#2B1422] text-[#FFF7FA]"
                        : "bg-[#FFEBF2] text-[#6D3F54] hover:text-[#2B1422]"
                    }`}
                  >
                    {tab}
                  </button>
                )
              )}
            </div>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-[#F5D5E2] bg-white p-6 text-base text-[#7D4960]">
              Loading visit records...
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-[#F5D5E2] bg-white p-7 space-y-2.5">
              <p
                style={{ fontFamily: "var(--font-display)" }}
                className="text-2xl font-semibold text-[#2B1422]"
              >
                No matching records found.
              </p>
              <p className="text-base text-[#6D3F54]">
                Try clearing your search filter or book a new patient visit.
              </p>
              <div className="pt-1">
                <Link
                  href="/"
                  className="inline-block rounded-xl bg-[#C22567] hover:bg-[#A31C55] text-white text-sm font-semibold px-4 py-2.5 transition"
                >
                  Book a Visit →
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((appt) => {
                const isConfirming = confirmDeleteId === appt.id;
                const isDeleting = deletingId === appt.id;

                return (
                  <article
                    key={appt.id}
                    className="rounded-2xl border border-[#F5D5E2] bg-white p-5 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-semibold text-[#2B1422]">
                          {appt.patient_name}
                        </h2>
                        {appt.patient_id && (
                          <span className="text-xs sm:text-sm font-mono bg-[#FFEBF2] text-[#2B1422] px-2.5 py-0.5 rounded-md">
                            {appt.patient_id}
                          </span>
                        )}
                        {appt.age !== null && (
                          <span className="text-xs sm:text-sm text-[#7D4960] tabular-nums">
                            {appt.age} {appt.age < 2 ? "yr" : "yrs"}
                            {appt.civil_status ? ` · ${appt.civil_status}` : ""}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-xs font-semibold px-3 py-0.5 rounded-full border ${
                            STATUS_BADGE_STYLES[appt.status]
                          }`}
                        >
                          {appt.status}
                        </span>

                        {isConfirming ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => handleDeleteRecord(appt)}
                              className="rounded-full bg-[#9E1650] hover:bg-[#7D103E] disabled:opacity-50 text-white text-xs font-semibold px-3 py-0.5 transition cursor-pointer"
                            >
                              {isDeleting ? "Deleting..." : "Confirm Delete"}
                            </button>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-full border border-[#F5D5E2] bg-[#FFF7FA] hover:bg-[#FFEBF2] disabled:opacity-50 text-[#6D3F54] text-xs font-semibold px-3 py-0.5 transition cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteId(appt.id)}
                            className="rounded-full border border-[#F2C2D5] bg-[#FFF7FA] hover:bg-[#FFEBF2] hover:border-[#C22567]/50 disabled:opacity-50 text-[#9E1650] text-xs font-semibold px-3 py-0.5 transition cursor-pointer"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>

                    {isConfirming && (
                      <p className="rounded-xl border border-[#F4C7D8] bg-[#FFF7FA] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#7A294B]">
                        Are you sure you want to permanently delete the visit record for{" "}
                        <span className="font-semibold text-[#2B1422]">
                          {appt.patient_name}
                        </span>
                        ?
                      </p>
                    )}

                    <p className="text-sm sm:text-base text-[#6D3F54] tabular-nums">
                      <span className="font-medium text-[#2B1422]">
                        {appt.visit_date} · {appt.time_slot}
                      </span>{" "}
                      — {appt.reason}
                    </p>

                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs sm:text-sm text-[#8E5A71]">
                      {appt.address && <span>Address: {appt.address}</span>}
                      {appt.mobile_no && (
                        <span className="tabular-nums">Mobile: {appt.mobile_no}</span>
                      )}
                      {appt.parent_name && (
                        <span>
                          Guardian: {appt.parent_name}
                          {appt.parent_mobile ? ` (${appt.parent_mobile})` : ""}
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <Footer />
    </main>
  );
}