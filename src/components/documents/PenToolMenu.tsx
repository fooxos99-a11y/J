"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/Button";
import { Tooltip } from "@/components/ui/Tooltip";

type PenToolMenuProps = {
  active: boolean;
  width: number;
  onActiveChange: (active: boolean) => void;
  onWidthChange: (width: number) => void;
};

const widths = [
  { value: 2 },
  { value: 4 },
  { value: 7 },
];

function PenIcon() {
  return (
    <span className="block text-[1.45rem] font-normal leading-none" aria-hidden="true">✎</span>
  );
}

export function PenToolMenu({ active, width, onActiveChange, onWidthChange }: PenToolMenuProps) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });

  return (
    <div>
      <Tooltip label="القلم">
        <Button
          type="button"
          variant="secondary"
          className="size-10 min-h-10 overflow-hidden rounded-lg p-0 text-zinc-950"
          aria-label="القلم"
          onClick={(event) => {
            onActiveChange(!active);
            const rect = event.currentTarget.getBoundingClientRect();
            setPosition({ top: rect.bottom + 6, left: rect.left + rect.width / 2 - 36 });
            setOpen((value) => !value);
          }}
        >
          <PenIcon />
        </Button>
      </Tooltip>
      {open && typeof document !== "undefined" ? createPortal(
        <div className="fixed z-[100] grid w-[4.5rem] gap-1 overflow-hidden rounded-lg border border-zinc-200 bg-white p-1.5 shadow-lg" style={position}>
          {widths.map((item) => (
            <Button
              key={item.value}
              type="button"
              variant="ghost"
              className="min-h-9 w-full overflow-hidden rounded-md px-2 focus-visible:ring-0"
              aria-label={`سماكة ${item.value}`}
              aria-pressed={width === item.value}
              onClick={() => {
                onWidthChange(item.value);
                onActiveChange(true);
                setOpen(false);
              }}
            >
              <span className="w-8 max-w-full rounded-full bg-zinc-900" style={{ height: item.value }} />
            </Button>
          ))}
        </div>,
        document.body,
      ) : null}
    </div>
  );
}
