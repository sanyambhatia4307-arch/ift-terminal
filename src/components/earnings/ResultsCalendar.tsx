"use client";

import { companies, dateNumber, inWeek, longDay, monthName, type ResultDay } from "@/components/earnings/days";
import { scrollMode } from "@/components/shell/events";
import { cn } from "@/lib/utils";

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MOST_WEEKS = 9;

/** The weeks that hold results. A day with results shows how many, and jumps to that day. */
export function ResultsCalendar({ days }: { days: ResultDay[] }) {
  const byDay = new Map(days.map((d) => [d.day, d.entries.length]));
  const top = Math.max(...byDay.values());
  const start = days[0].day - inWeek(days[0].day);
  const last = days[days.length - 1].day;
  const weeks = Math.min(MOST_WEEKS, Math.floor((last - start) / 7) + 1);
  const cells = Array.from({ length: weeks * 7 }, (_, i) => start + i);

  return (
    <div className="grid grid-cols-7 gap-1">
      {WEEK.map((d) => (
        <span key={d} className="cap pb-1 text-center" aria-hidden>
          {d}
        </span>
      ))}
      {cells.map((day, i) => {
        const n = byDay.get(day);
        const date = dateNumber(day);
        const label = i === 0 || date === 1 ? `${date} ${monthName(day)}` : date;
        if (!n)
          return (
            <span key={day} className="cap h-[52px] pt-1.5 text-center" aria-hidden>
              {label}
            </span>
          );
        const busy = n > 1 && n >= top / 2;
        return (
          <button
            key={day}
            type="button"
            aria-label={`${longDay(day)}, ${companies(n)}. Go to this day.`}
            onClick={() => document.getElementById(`day-${day}`)?.scrollIntoView({ behavior: scrollMode() })}
            className={cn(
              "h-[52px] rounded-[3px] pt-1.5 text-center leading-tight hover:outline-2 hover:outline-ink",
              busy ? "bg-[var(--bar)] text-white" : "bg-lift"
            )}
          >
            <span className={cn("block text-[13px]", !busy && "text-second")}>{label}</span>
            <span className="block text-[17px] font-medium">{n}</span>
          </button>
        );
      })}
    </div>
  );
}
