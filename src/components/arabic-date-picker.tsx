"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { PressableOption } from "@/components/pressable-option";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["سبت", "أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة"] as const;

const MONTHS = [
  "كانون الثاني",
  "شباط",
  "آذار",
  "نيسان",
  "أيار",
  "حزيران",
  "تموز",
  "آب",
  "أيلول",
  "تشرين الأول",
  "تشرين الثاني",
  "كانون الأول",
] as const;

function daysInMonth(year: number, monthIndex: number) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

/** Saturday-first index for a given date */
function saturdayFirstWeekday(year: number, monthIndex: number, day: number) {
  const js = new Date(year, monthIndex, day).getDay(); // 0=Sun
  return (js + 1) % 7; // 0=Sat
}

function clampDay(year: number, month: number, day: number) {
  return Math.min(day, daysInMonth(year, month - 1));
}

function formatArabicDate(year: number, month: number, day: number) {
  const safeDay = clampDay(year, month, day);
  return `${safeDay} ${MONTHS[month - 1]} ${year}`;
}

export function ArabicDatePicker({
  label,
  year,
  month,
  day,
  onChange,
  minYear = 1940,
  maxYear = 2100,
  helper,
  trailingBadge,
  disableFuture = false,
}: {
  label: string;
  year: number;
  month: number;
  day: number;
  onChange: (next: { year: number; month: number; day: number }) => void;
  minYear?: number;
  maxYear?: number;
  helper?: string;
  trailingBadge?: string;
  /** يمنع اختيار تواريخ بعد اليوم */
  disableFuture?: boolean;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(year);
  const [viewMonth, setViewMonth] = useState(month); // 1-12
  const [pulseDay, setPulseDay] = useState<number | null>(null);

  useEffect(() => {
    if (!open) return;
    setViewYear(year);
    setViewMonth(month);
  }, [open, year, month]);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const years = useMemo(() => {
    const list: number[] = [];
    for (let y = maxYear; y >= minYear; y--) list.push(y);
    return list;
  }, [minYear, maxYear]);

  const cells = useMemo(() => {
    const first = saturdayFirstWeekday(viewYear, viewMonth - 1, 1);
    const count = daysInMonth(viewYear, viewMonth - 1);
    const prevCount = daysInMonth(
      viewMonth === 1 ? viewYear - 1 : viewYear,
      viewMonth === 1 ? 11 : viewMonth - 2,
    );
    const items: {
      day: number;
      inMonth: boolean;
      year: number;
      month: number;
    }[] = [];

    for (let i = 0; i < first; i++) {
      const d = prevCount - first + i + 1;
      const m = viewMonth === 1 ? 12 : viewMonth - 1;
      const y = viewMonth === 1 ? viewYear - 1 : viewYear;
      items.push({ day: d, inMonth: false, year: y, month: m });
    }
    for (let d = 1; d <= count; d++) {
      items.push({ day: d, inMonth: true, year: viewYear, month: viewMonth });
    }
    while (items.length % 7 !== 0 || items.length < 42) {
      const d = items.length - (first + count) + 1;
      const m = viewMonth === 12 ? 1 : viewMonth + 1;
      const y = viewMonth === 12 ? viewYear + 1 : viewYear;
      items.push({ day: d, inMonth: false, year: y, month: m });
    }
    return items.slice(0, 42);
  }, [viewYear, viewMonth]);

  const today = new Date();
  const todayY = today.getFullYear();
  const todayM = today.getMonth() + 1;
  const todayD = today.getDate();

  function shiftMonth(delta: number) {
    let m = viewMonth + delta;
    let y = viewYear;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    y = Math.min(maxYear, Math.max(minYear, y));
    setViewMonth(m);
    setViewYear(y);
  }

  function isFuture(y: number, m: number, d: number) {
    if (!disableFuture) return false;
    const stamp = y * 10000 + m * 100 + d;
    const todayStamp = todayY * 10000 + todayM * 100 + todayD;
    return stamp > todayStamp;
  }

  function selectDate(y: number, m: number, d: number) {
    if (y < minYear || y > maxYear) return;
    if (isFuture(y, m, d)) return;
    setPulseDay(d);
    onChange({ year: y, month: m, day: d });
    window.setTimeout(() => {
      setOpen(false);
      setPulseDay(null);
    }, 180);
  }

  function goToday() {
    const y = Math.min(maxYear, Math.max(minYear, todayY));
    selectDate(y, todayM, todayD);
  }

  return (
    <div ref={rootRef} className="relative space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-base font-medium text-[color:var(--ink)]">
          {label}
        </label>
        <div className="flex flex-wrap items-center gap-2">
          {trailingBadge ? (
            <span className="rounded-full bg-[color:var(--river)]/10 px-3 py-1 text-xs font-semibold text-[color:var(--river)]">
              {trailingBadge}
            </span>
          ) : null}
          <span className="rounded-full bg-[color:var(--leaf-soft)] px-3 py-1 text-xs font-semibold text-[color:var(--leaf)]">
            {formatArabicDate(year, month, day)}
          </span>
        </div>
      </div>
      {helper ? (
        <p className="text-sm leading-7 text-[color:var(--ink-soft)]">{helper}</p>
      ) : null}

      <PressableOption
        aria-haspopup="dialog"
        aria-expanded={open}
        active={open}
        onSelect={() => setOpen((v) => !v)}
        className={cn(
          "group flex h-14 w-full items-center justify-between gap-3 rounded-2xl border px-4 text-right transition touch-manipulation",
          "border-[color:var(--line)] bg-white shadow-[0_10px_30px_rgba(15,92,69,0.06)]",
          "hover:border-[color:var(--leaf)] hover:shadow-[0_14px_36px_rgba(15,92,69,0.1)]",
          open && "border-[color:var(--leaf)] ring-2 ring-[color:var(--leaf)]/20",
        )}
      >
        <span className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[color:var(--leaf-soft)] text-[color:var(--leaf)] transition group-hover:scale-105">
            <CalendarDays className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-xs text-[color:var(--ink-soft)]">
              اختر من التقويم
            </span>
            <span className="block text-base font-bold text-[color:var(--ink)]">
              {formatArabicDate(year, month, day)}
            </span>
          </span>
        </span>
        <span className="text-xs font-semibold text-[color:var(--river)]">
          {open ? "إغلاق" : "فتح"}
        </span>
      </PressableOption>

      {open ? (
        <div
          role="dialog"
          aria-label={label}
          className="animate-in fade-in zoom-in-95 absolute z-50 mt-2 w-full min-w-[18rem] overflow-hidden rounded-[1.5rem] border border-[color:var(--line)] bg-[linear-gradient(180deg,#ffffff_0%,#f4faf7_100%)] p-4 shadow-[0_28px_70px_rgba(15,92,69,0.18)] duration-200"
        >
          <div className="mb-4 flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-10 w-10 rounded-xl border-[color:var(--line)]"
              onClick={() => shiftMonth(1)}
              aria-label="الشهر التالي"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>

            <div className="grid flex-1 grid-cols-2 gap-2">
              <select
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                className="h-10 rounded-xl border border-[color:var(--line)] bg-white px-2 text-sm font-semibold text-[color:var(--ink)] outline-none focus:border-[color:var(--leaf)]"
                aria-label="الشهر"
              >
                {MONTHS.map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </select>
              <select
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                className="h-10 rounded-xl border border-[color:var(--line)] bg-white px-2 text-sm font-semibold text-[color:var(--ink)] outline-none focus:border-[color:var(--leaf)]"
                aria-label="السنة"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-10 w-10 rounded-xl border-[color:var(--line)]"
              onClick={() => shiftMonth(-1)}
              aria-label="الشهر السابق"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
          </div>

          <div className="mb-2 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[color:var(--ink-soft)]">
            {WEEKDAYS.map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((cell, idx) => {
              const selected =
                cell.inMonth &&
                cell.year === year &&
                cell.month === month &&
                cell.day === day;
              const isToday =
                cell.year === todayY &&
                cell.month === todayM &&
                cell.day === todayD;
              const future = isFuture(cell.year, cell.month, cell.day);
              const disabled = !cell.inMonth || future;
              const pulsing = selected && pulseDay === cell.day;
              return (
                <PressableOption
                  key={`${cell.year}-${cell.month}-${cell.day}-${idx}`}
                  disabled={disabled}
                  active={selected}
                  onSelect={() =>
                    selectDate(cell.year, cell.month, cell.day)
                  }
                  className={cn(
                    "relative flex h-10 items-center justify-center rounded-xl text-sm font-semibold transition touch-manipulation",
                    cell.inMonth && !future
                      ? "text-[color:var(--ink)] hover:bg-[color:var(--leaf-soft)]"
                      : "cursor-default text-[color:var(--line)]",
                    selected &&
                      "bg-[color:var(--leaf)] text-white shadow-[0_8px_18px_rgba(15,92,69,0.28)] hover:bg-[color:var(--leaf)]",
                    !selected && isToday && "ring-2 ring-[color:var(--gold)]/70",
                    pulsing && "scale-110",
                  )}
                >
                  {cell.day}
                </PressableOption>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-[color:var(--line)] pt-3">
            <Button
              type="button"
              variant="ghost"
              className="rounded-xl text-[color:var(--river)] hover:bg-[color:var(--sand)]"
              onClick={goToday}
            >
              اليوم
            </Button>
            <p className="text-xs text-[color:var(--ink-soft)]">
              تنقّل بالأسهم أو اختر الشهر والسنة مباشرة
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
