import { useEffect, useRef } from "react";
import { Medicine } from "@/context/AppContext";

/** Format Date → "08:00 AM" matching the stored medicine time format */
function getCurrentTimeStr(): string {
  const now = new Date();
  let h = now.getHours();
  const m = now.getMinutes();
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12;
  if (h === 0) h = 12;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")} ${ampm}`;
}

interface Options {
  medicines: Medicine[];
  onReminder: (medicine: Medicine) => void;
}

/**
 * Polls every 30 s. When a medicine's scheduled time matches the current
 * HH:MM AM/PM and has not been taken today, fires onReminder once per minute
 * per medicine (tracked by a ref so re-renders don't reset it).
 */
export function useMedicineReminder({ medicines, onReminder }: Options) {
  // key = `${id}_${YYYY-MM-DD}_${HH:MM AM/PM}` — prevents re-firing in same minute
  const firedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const check = () => {
      const now = new Date();
      const todayStr = now.toDateString();
      const currentTime = getCurrentTimeStr();

      for (const med of medicines) {
        if (med.taken && med.lastTakenDate === todayStr) continue;
        if (med.time !== currentTime) continue;

        const key = `${med.id}_${todayStr}_${currentTime}`;
        if (firedRef.current.has(key)) continue;

        firedRef.current.add(key);
        onReminder(med);
      }
    };

    check(); // run immediately on mount / medicine change
    const interval = setInterval(check, 30_000);
    return () => clearInterval(interval);
  }, [medicines, onReminder]);
}
