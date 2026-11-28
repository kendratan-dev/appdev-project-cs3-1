"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import Footer from "@/components/Footer";
import {
  Appointment,
  NEXT_STATUS,
  ACTION_LABELS,
  STATUS_BADGE_STYLES,
} from "@/lib/clinic";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function LiveQueuePage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchQueue() {
      const { data, error } = await supabase
        .from("appointments")
        .select("*")
        .order("visit_date", { ascending: true })
        .order("created_at", { ascending: true });

      if (cancelled) return;
      if (error) {
        setFeedback({ type: "error", text: error.message });
      } else {
        setAppointments((data as Appointment[]) || []);
      }
      setLoading(false);
    }

    fetchQueue();
    return () => {
      cancelled = true;
    };
  }, []);

  const activeQueue = useMemo(
    () => appointments.filter((appt) => appt.status !== "Completed"),
    [appointments]
  );

  const scheduledCount = useMemo(
    () => activeQueue.filter((appt) => appt.status === "Scheduled").length,
    [activeQueue]
  );

  const inProgressCount = useMemo(
    () => activeQueue.filter((appt) => appt.status === "In Progress").length,
    [activeQueue]
  );

  async function handleAdvanceStatus(appt: Appointment) {
    const nextStatus = NEXT_STATUS[appt.status];
    if (!nextStatus) return;

    setUpdatingId(appt.id);
    setFeedback(null);

    const { error } = await supabase
      .from("appointments")
      .update({ status: nextStatus })
      .eq("id", appt.id);

    setUpdatingId(null);

    if (error) {
      setFeedback({ type: "error", text: error.message });
      return;
    }

    setAppointments((prev) =>
      prev.map((item) =>
        item.id === appt.id ? { ...item, status: nextStatus } : item
      )
    );
    setFeedback({
      type: "success",
      text: `${appt.patient_name} updated to ${nextStatus}.`,
    });
  }

  return (
    <main className="min-h-screen flex flex-col text-base">
      <div className="flex-1 py-7 sm:py-9 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto space-y-5">
          <div className="rounded-2xl border border-[#F5D5E2] bg-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C22567]">
                Kalinga Queue · Live Board
              </p>
              <h1
                style={{ fontFamily: "var(--font-display)" }}
                className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#2B1422] mt-0.5"
              >
                Live Queue
              </h1>
              <p className="text-sm sm:text-base text-[#6D3F54] mt-1">
                Manage waiting and active consultations in order.
              </p>
            </div>

            <div className="flex items-center gap-3 tabular-nums shrink-0">
              <div className="rounded-xl border border-[#F5D5E2] bg-[#FFF7FA] px-3.5 py-2">
                <span className="text-[#7D4960] block text-[11px] uppercase tracking-wider font-semibold">
                  Scheduled
                </span>
                <span className="font-bold text-lg text-[#2B1422]">
                  {scheduledCount}
                </span>
              </div>
              <div className="rounded-xl border border-[#F5D5E2] bg-[#FFEBF2] px-3.5 py-2">
                <span className="text-[#8A1B4A] block text-[11px] uppercase tracking-wider font-semibold">
                  In Progress
                </span>
                <span className="font-bold text-lg text-[#C22567]">
                  {inProgressCount}
                </span>
              </div>
            </div>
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

          {loading ? (
            <div className="rounded-2xl border border-[#F5D5E2] bg-white p-6 text-base text-[#7D4960]">
              Loading live queue...
            </div>
          ) : activeQueue.length === 0 ? (
            <div className="rounded-2xl border border-[#F5D5E2] bg-white p-7 space-y-2.5">
              <p
                style={{ fontFamily: "var(--font-display)" }}
                className="text-2xl font-semibold text-[#2B1422]"
              >
                No patients waiting in the queue.
              </p>
              <p className="text-base text-[#6D3F54]">
                New appointments booked on the intake page appear here automatically.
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
              {activeQueue.map((appt, index) => {
                const actionLabel = ACTION_LABELS[appt.status];
                return (
                  <article
                    key={appt.id}
                    className="rounded-2xl border border-[#F5D5E2] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs sm:text-sm font-bold font-mono px-2.5 py-0.5 rounded-full bg-[#2B1422] text-[#FFF7FA] tabular-nums">
                          #{index + 1}
                        </span>
                        <span
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                            STATUS_BADGE_STYLES[appt.status]
                          }`}
                        >
                          {appt.status}
                        </span>
                        {appt.patient_id && (
                          <span className="text-xs sm:text-sm font-mono bg-[#FFEBF2] text-[#2B1422] px-2.5 py-0.5 rounded-md">
                            {appt.patient_id}
                          </span>
                        )}
                      </div>

                      <h2 className="text-lg font-semibold text-[#2B1422] pt-0.5">
                        {appt.patient_name}
                        {appt.age !== null ? (
                          <span className="text-sm font-normal text-[#7D4960] ml-2 tabular-nums">
                            ({appt.age} {appt.age < 2 ? "yr" : "yrs"})
                          </span>
                        ) : null}
                      </h2>

                      <p className="text-sm sm:text-base text-[#6D3F54] tabular-nums">
                        {appt.visit_date} · {appt.time_slot} —{" "}
                        <span className="text-[#2B1422] font-medium">{appt.reason}</span>
                      </p>

                      {appt.address && (
                        <p className="text-sm text-[#8E5A71]">{appt.address}</p>
                      )}
                    </div>

                    {actionLabel && (
                      <button
                        type="button"
                        disabled={updatingId === appt.id}
                        onClick={() => handleAdvanceStatus(appt)}
                        className="shrink-0 rounded-xl bg-[#C22567] hover:bg-[#A31C55] disabled:opacity-50 text-white text-sm font-semibold px-4 py-2.5 transition cursor-pointer"
                      >
                        {updatingId === appt.id ? "Updating..." : actionLabel}
                      </button>
                    )}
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