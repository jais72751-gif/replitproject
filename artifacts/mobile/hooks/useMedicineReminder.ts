import { useEffect, useRef } from "react";
import { Medicine } from "@/context/AppContext";

/** Parse "08:00 AM" / "12:30 PM" → { h24: number, min: number } */
function parseTime(timeStr: string): { h24: number; min: number } | null {
  const m = timeStr.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return null;
  let h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  const ampm = m[3].toUpperCase();
  if (ampm === "AM") {
    if (h === 12) h = 0;
  } else {
    if (h !== 12) h += 12;
  }
  return { h24: h, min };
}

/** Milliseconds from now until the next occurrence of h24:min (today or tomorrow) */
function msUntil(h24: number, min: number): number {
  const now = new Date();
  const target = new Date(now);
  target.setHours(h24, min, 0, 0);
  let diff = target.getTime() - now.getTime();
  if (diff <= 0) {
    // Already past today — schedule for tomorrow
    diff += 24 * 60 * 60 * 1000;
  }
  return diff;
}

interface Options {
  medicines: Medicine[];
  onReminder: (medicine: Medicine) => void;
}

/**
 * Schedules a precise timer for every medicine's exact reminder time.
 * Fires at the correct minute (not polling) — replaces itself every 24 h.
 * Deduplicates within the same minute via a ref Set.
 */
export function useMedicineReminder({ medicines, onReminder }: Options) {
  // key = `${id}_${YYYY-MM-DD}_${HH:MM}` — fires once per medicine per minute
  const firedRef = useRef<Set<string>>(new Set());
  // Per-medicine timeout IDs so we can clear them on re-schedule
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    // Clear any previous timers when medicines list changes
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current.clear();

    const schedule = (med: Medicine) => {
      const parsed = parseTime(med.time);
      if (!parsed) return;

      const delay = msUntil(parsed.h24, parsed.min);

      const timer = setTimeout(() => {
        const today = new Date().toDateString();
        const key = `${med.id}_${today}_${med.time}`;

        // Check not already taken today and not already fired this minute
        if (!firedRef.current.has(key)) {
          firedRef.current.add(key);
          onReminder(med);
        }

        // Re-schedule for the same time tomorrow
        schedule(med);
      }, delay);

      timersRef.current.set(med.id, timer);
    };

    medicines.forEach(schedule);

    return () => {
      timersRef.current.forEach((t) => clearTimeout(t));
      timersRef.current.clear();
    };
  }, [medicines, onReminder]);
}
