export type VisitStatus = "Scheduled" | "In Progress" | "Completed" | string;

export interface QueueAppointmentItem {
  id: string | number;
  status?: VisitStatus | null;
  reason?: string | null;
  visit_type?: string | null;
  chief_complaint?: string | null;
  priority_level?: "Urgent" | "Priority" | "Routine" | string;
}

export interface WaitTimeEstimate {
  estimatedMinutes: number;
  queuePosition: number;
  activeInProgressCount: number;
  priorityLabel: "Urgent" | "Priority" | "Routine";
  summaryText: string;
}

const DEFAULT_MINUTES_BY_VISIT_TYPE: Record<string, number> = {
  "Follow-up": 10,
  "Follow Up": 10,
  "Check-up": 15,
  "Checkup": 15,
  "Consultation": 15,
  "Urgent Care": 20,
  "Medical Certificate": 10,
};

function getCombinedContextText(item: QueueAppointmentItem): string {
  return `${item.reason ?? ""} ${item.visit_type ?? ""} ${item.chief_complaint ?? ""}`;
}

export function inferPriorityLevel(
  complaintOrType?: string | null,
  explicitPriority?: string | null
): "Urgent" | "Priority" | "Routine" {
  if (
    explicitPriority === "Urgent" ||
    explicitPriority === "Priority" ||
    explicitPriority === "Routine"
  ) {
    return explicitPriority;
  }

  const text = `${complaintOrType ?? ""}`.toLowerCase();
  const urgentKeywords = [
    "fever",
    "chest",
    "shortness of breath",
    "bleeding",
    "dizzy",
    "severe",
    "pain",
    "emergency",
    "urgent",
  ];
  const priorityKeywords = ["senior", "pwd", "pregnant", "child", "pediatric"];

  if (urgentKeywords.some((word) => text.includes(word))) {
    return "Urgent";
  }
  if (priorityKeywords.some((word) => text.includes(word))) {
    return "Priority";
  }
  return "Routine";
}

export function getConsultationDurationMinutes(
  visitTypeOrReason?: string | null
): number {
  if (!visitTypeOrReason) return 15;
  const trimmed = visitTypeOrReason.trim();
  if (DEFAULT_MINUTES_BY_VISIT_TYPE[trimmed] !== undefined) {
    return DEFAULT_MINUTES_BY_VISIT_TYPE[trimmed];
  }

  const lower = trimmed.toLowerCase();
  if (lower.includes("follow")) return 10;
  if (lower.includes("certificate")) return 10;
  if (lower.includes("urgent")) return 20;
  return 15;
}

export function estimateQueueWaitTimes<T extends QueueAppointmentItem>(
  appointments: T[],
  avgMinutesPerVisit = 15
): Array<T & { waitEstimate: WaitTimeEstimate }> {
  const activeInProgress = appointments.filter(
    (item) => item.status === "In Progress"
  );

  const scheduledItems = appointments.filter(
    (item) => item.status === "Scheduled"
  );

  const priorityRank: Record<string, number> = {
    Urgent: 0,
    Priority: 1,
    Routine: 2,
  };

  const orderedScheduled = [...scheduledItems].sort((a, b) => {
    const pA = inferPriorityLevel(getCombinedContextText(a), a.priority_level);
    const pB = inferPriorityLevel(getCombinedContextText(b), b.priority_level);
    return (priorityRank[pA] ?? 2) - (priorityRank[pB] ?? 2);
  });

  const estimateMap = new Map<string | number, WaitTimeEstimate>();

  let cumulativeWait = activeInProgress.reduce(
    (sum, item) =>
      sum +
      (getConsultationDurationMinutes(item.reason ?? item.visit_type) ||
        avgMinutesPerVisit),
    0
  );

  orderedScheduled.forEach((item, index) => {
    const priorityLabel = inferPriorityLevel(
      getCombinedContextText(item),
      item.priority_level
    );
    const estimatedMinutes =
      index === 0 && activeInProgress.length === 0 ? 0 : cumulativeWait;

    estimateMap.set(item.id, {
      estimatedMinutes,
      queuePosition: index + 1,
      activeInProgressCount: activeInProgress.length,
      priorityLabel,
      summaryText:
        estimatedMinutes === 0
          ? "Up next / Minimal wait"
          : `~${estimatedMinutes} min est. wait (#${index + 1} in queue)`,
    });

    cumulativeWait +=
      getConsultationDurationMinutes(item.reason ?? item.visit_type) ||
      avgMinutesPerVisit;
  });

  return appointments.map((item) => {
    const priorityLabel = inferPriorityLevel(
      getCombinedContextText(item),
      item.priority_level
    );

    const fallback: WaitTimeEstimate =
      item.status === "In Progress"
        ? {
            estimatedMinutes: 0,
            queuePosition: 0,
            activeInProgressCount: activeInProgress.length,
            priorityLabel,
            summaryText: "Currently in consultation",
          }
        : {
            estimatedMinutes: 0,
            queuePosition: 0,
            activeInProgressCount: activeInProgress.length,
            priorityLabel,
            summaryText: "Visit completed",
          };

    return {
      ...item,
      waitEstimate: estimateMap.get(item.id) ?? fallback,
    };
  });
}