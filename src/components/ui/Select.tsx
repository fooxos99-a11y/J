"use client";

import type { ChangeEvent, ReactElement, ReactNode, SelectHTMLAttributes } from "react";
import { Children, isValidElement, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";

type SelectOption = {
  label: string;
  value: string;
  disabled?: boolean;
};

type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "onChange"> & {
  onChange?: (event: ChangeEvent<HTMLSelectElement>) => void;
};

function getOptions(children: SelectProps["children"]) {
  return Children.toArray(children)
    .filter((child): child is ReactElement<{ value?: string; disabled?: boolean; children?: ReactNode }> => isValidElement(child))
    .map((child) => ({
      label: String(child.props.children ?? child.props.value ?? ""),
      value: String(child.props.value ?? child.props.children ?? ""),
      disabled: child.props.disabled,
    }));
}

export function Select({ className, children, value, defaultValue, onChange, disabled, ...props }: SelectProps) {
  const options = useMemo(() => getOptions(children), [children]);
  const [internalValue, setInternalValue] = useState(String(defaultValue ?? options[0]?.value ?? ""));
  const [open, setOpen] = useState(false);
  const selectRef = useRef<HTMLDivElement>(null);
  const selectedValue = String(value ?? internalValue);
  const selected = options.find((option) => option.value === selectedValue) ?? options[0];

  useEffect(() => {
    function closeOnOutsideClick(event: MouseEvent) {
      if (!selectRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, []);

  function selectOption(option: SelectOption) {
    if (option.disabled || disabled) return;
    setInternalValue(option.value);
    setOpen(false);
    onChange?.({ target: { value: option.value }, currentTarget: { value: option.value } } as ChangeEvent<HTMLSelectElement>);
  }

  return (
    <div ref={selectRef} className={cn("relative w-full", className)}>
      <select
        className="sr-only"
        value={selectedValue}
        disabled={disabled}
        onChange={onChange}
        tabIndex={-1}
        {...props}
      >
        {children}
      </select>

      <button
        type="button"
        disabled={disabled}
        className={cn(
          "flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-900 shadow-sm outline-none transition hover:border-teal-200 hover:bg-teal-50/40 focus:border-teal-500 focus:ring-4 focus:ring-teal-100 disabled:cursor-not-allowed disabled:opacity-60",
          open && "border-teal-500 ring-4 ring-teal-100",
        )}
        onClick={() => options.length > 0 && setOpen((value) => !value)}
      >
        <span className="truncate">{selected?.label ?? ""}</span>
        <svg className={cn("size-4 shrink-0 text-teal-700 transition", open && "rotate-180")} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open ? (
        <div className="absolute inset-x-0 top-full z-40 mt-2 max-h-64 overflow-auto rounded-xl border border-zinc-200 bg-white p-1 shadow-xl shadow-zinc-950/10">
          {options.filter((option) => !option.disabled).map((option) => (
            <button
              key={option.value}
              type="button"
              disabled={option.disabled}
              className={cn(
                "flex min-h-10 w-full cursor-pointer items-center rounded-lg px-3 text-start text-sm transition hover:bg-teal-50 hover:text-teal-800 disabled:cursor-not-allowed disabled:opacity-50",
                option.value === selectedValue && "font-semibold text-teal-700",
              )}
              onClick={() => selectOption(option)}
            >
              {option.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
