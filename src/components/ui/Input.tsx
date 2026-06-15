"use client";

import type { ChangeEvent, InputHTMLAttributes } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { Select } from "@/components/ui/Select";

type InputProps = InputHTMLAttributes<HTMLInputElement>;

const months = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];

const days = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function inputClass(className?: string) {
  return cn(
    "min-h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm shadow-sm outline-none transition placeholder:text-zinc-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-100",
    className,
  );
}

function normalizeValue(value: InputProps["value"] | InputProps["defaultValue"]) {
  return typeof value === "string" ? value : "";
}

function parseDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

function formatDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function displayDate(value: string) {
  const date = parseDate(value);
  if (!date) return "";
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

function sameDay(a: Date | null, b: Date) {
  return Boolean(a && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate());
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function DateInput({ className, value, defaultValue, onChange, placeholder, disabled, min, max, ...props }: InputProps) {
  const initialDate = parseDate(normalizeValue(value) || normalizeValue(defaultValue)) ?? new Date();
  const [open, setOpen] = useState(false);
  const [internalValue, setInternalValue] = useState(normalizeValue(defaultValue));
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const wrapperRef = useRef<HTMLDivElement>(null);
  const selectedValue = normalizeValue(value) || internalValue;
  const selectedDate = parseDate(selectedValue);
  const minDate = typeof min === "string" ? parseDate(min) : null;
  const maxDate = typeof max === "string" ? parseDate(max) : null;
  const currentYear = new Date().getFullYear();
  const years = useMemo(() => Array.from({ length: 21 }, (_, index) => currentYear - 10 + index), [currentYear]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const start = new Date(firstDay);
    start.setDate(firstDay.getDate() - firstDay.getDay());

    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      return date;
    });
  }, [viewMonth, viewYear]);

  useEffect(() => {
    function closeOnOutsideClick(event: MouseEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, []);

  function moveMonth(step: number) {
    const next = new Date(viewYear, viewMonth + step, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  }

  function toggleCalendar() {
    if (!open && selectedDate) {
      setViewYear(selectedDate.getFullYear());
      setViewMonth(selectedDate.getMonth());
    }
    setOpen((value) => !value);
  }

  function chooseDate(date: Date) {
    if (isDateDisabled(date)) return;
    const nextValue = formatDate(date);
    setInternalValue(nextValue);
    setViewYear(date.getFullYear());
    setViewMonth(date.getMonth());
    setOpen(false);
    onChange?.({ target: { value: nextValue }, currentTarget: { value: nextValue } } as ChangeEvent<HTMLInputElement>);
  }

  function isDateDisabled(date: Date) {
    const day = startOfDay(date);
    return Boolean((minDate && day < startOfDay(minDate)) || (maxDate && day > startOfDay(maxDate)));
  }

  return (
    <div ref={wrapperRef} className={cn("relative w-full", className)}>
      <input className="sr-only" type="date" min={min} max={max} value={selectedValue} disabled={disabled} onChange={onChange} tabIndex={-1} {...props} />

      <button
        type="button"
        disabled={disabled}
        className={cn(
          inputClass("flex cursor-pointer items-center justify-between gap-3 text-start disabled:cursor-not-allowed disabled:opacity-60"),
          open && "border-teal-500 ring-4 ring-teal-100",
        )}
        onClick={toggleCalendar}
      >
        <span className={cn("truncate", !selectedValue && "text-teal-600")}>{selectedValue ? displayDate(selectedValue) : placeholder}</span>
        <svg className="size-4 shrink-0 text-teal-600" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M7 3v4M17 3v4M4 9h16M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>

      {open ? (
        <div className="absolute inset-x-0 top-full z-[80] mt-2 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xl shadow-zinc-950/10">
          <div className="mb-4 flex items-center justify-between gap-2">
            <button type="button" className="grid size-9 cursor-pointer place-items-center rounded-full text-zinc-700 transition hover:bg-zinc-100" onClick={() => moveMonth(-1)} aria-label="الشهر السابق">
              <span aria-hidden="true">‹</span>
            </button>

            <div className="grid flex-1 grid-cols-2 gap-2">
              <Select value={String(viewYear)} onChange={(event) => setViewYear(Number(event.target.value))}>
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </Select>
              <Select value={String(viewMonth)} onChange={(event) => setViewMonth(Number(event.target.value))}>
                {months.map((month, index) => (
                  <option key={month} value={index}>
                    {month}
                  </option>
                ))}
              </Select>
            </div>

            <button type="button" className="grid size-9 cursor-pointer place-items-center rounded-full text-zinc-700 transition hover:bg-zinc-100" onClick={() => moveMonth(1)} aria-label="الشهر التالي">
              <span aria-hidden="true">›</span>
            </button>
          </div>

          <div dir="ltr" className="grid grid-cols-7 gap-1 text-center text-xs text-zinc-500">
            {days.map((day) => (
              <span key={day} className="py-2">
                {day}
              </span>
            ))}
          </div>

          <div dir="ltr" className="grid grid-cols-7 gap-1 text-center">
            {calendarDays.map((date) => {
              const isCurrentMonth = date.getMonth() === viewMonth;
              const isSelected = sameDay(selectedDate, date);
              const isToday = sameDay(new Date(), date);
              const dateDisabled = isDateDisabled(date);

              return (
                <button
                  key={formatDate(date)}
                  type="button"
                  disabled={dateDisabled}
                  className={cn(
                    "grid aspect-square cursor-pointer place-items-center rounded-full text-sm transition hover:bg-teal-50 hover:text-teal-700",
                    !isCurrentMonth && "text-zinc-400",
                    dateDisabled && "cursor-not-allowed text-zinc-300 opacity-50 hover:bg-transparent hover:text-zinc-300",
                    isToday && "bg-teal-50 text-teal-700",
                    isSelected && !dateDisabled && "bg-teal-600 text-white hover:bg-teal-600 hover:text-white",
                  )}
                  onClick={() => chooseDate(date)}
                >
                  {date.getDate()}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function Input({ className, type, ...props }: InputProps) {
  if (type === "date") {
    return <DateInput className={className} {...props} />;
  }

  return <input type={type} className={inputClass(className)} {...props} />;
}
