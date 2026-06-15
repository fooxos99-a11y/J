"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

type Meridiem = "ص" | "م";

type TimeFieldProps = {
  value: string;
  onChange: (value: string) => void;
  className?: string;
};

function toParts(value: string) {
  const [rawHour = "0", rawMinute = "0"] = value.split(":");
  const hour24 = Number(rawHour);
  const meridiem: Meridiem = hour24 >= 12 ? "م" : "ص";
  const hour12 = hour24 % 12 || 12;

  return {
    hour: String(hour12).padStart(2, "0"),
    minute: rawMinute.padStart(2, "0").slice(0, 2),
    meridiem,
  };
}

function toValue(hour: string, minute: string, meridiem: Meridiem) {
  const normalizedHour = Math.min(12, Math.max(1, Number(hour) || 1));
  const normalizedMinute = Math.min(59, Math.max(0, Number(minute) || 0));
  const hour24 = meridiem === "م" ? (normalizedHour % 12) + 12 : normalizedHour % 12;

  return `${String(hour24).padStart(2, "0")}:${String(normalizedMinute).padStart(2, "0")}`;
}

export function TimeField({ value, onChange, className }: TimeFieldProps) {
  const [open, setOpen] = useState(false);
  const parts = toParts(value);

  function update(next: Partial<typeof parts>) {
    onChange(toValue(next.hour ?? parts.hour, next.minute ?? parts.minute, next.meridiem ?? parts.meridiem));
  }

  return (
    <div
      className={cn(
        "relative flex min-h-11 w-full items-center rounded-xl border border-zinc-200 bg-white px-3 text-sm shadow-sm transition focus-within:border-teal-500 focus-within:ring-4 focus-within:ring-teal-100",
        className,
      )}
    >
      <input
        aria-label="الدقيقة"
        inputMode="numeric"
        maxLength={2}
        value={parts.minute}
        onChange={(event) => update({ minute: event.target.value.replace(/\D/g, "") })}
        className="w-9 bg-transparent text-center outline-none"
      />
      <span className="text-zinc-400">:</span>
      <input
        aria-label="الساعة"
        inputMode="numeric"
        maxLength={2}
        value={parts.hour}
        onChange={(event) => update({ hour: event.target.value.replace(/\D/g, "") })}
        className="w-9 bg-transparent text-center outline-none"
      />

      <div className="relative ms-auto">
        <button
          type="button"
          className="cursor-pointer rounded-lg px-2 py-1 font-bold text-zinc-700 hover:bg-teal-50 hover:text-teal-800"
          onClick={() => setOpen((value) => !value)}
          aria-label="اختيار الفترة"
        >
          {parts.meridiem}
        </button>
        {open ? (
          <div className="absolute end-0 top-9 z-20 grid min-w-14 overflow-hidden rounded-xl border border-zinc-200 bg-white p-1 shadow-xl shadow-zinc-950/10">
            {(["ص", "م"] as const).map((item) => (
              <button
                key={item}
                type="button"
                className={cn(
                  "cursor-pointer rounded-lg px-3 py-2 text-sm font-bold hover:bg-teal-50 hover:text-teal-800",
                  item === parts.meridiem && "bg-teal-50 text-teal-800",
                )}
                onClick={() => {
                  update({ meridiem: item });
                  setOpen(false);
                }}
              >
                {item}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
