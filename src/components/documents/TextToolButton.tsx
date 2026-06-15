"use client";

import { Button } from "@/components/ui/Button";
import { Tooltip } from "@/components/ui/Tooltip";

type TextToolButtonProps = {
  onClick: () => void;
};

export function TextToolButton({ onClick }: TextToolButtonProps) {
  return (
    <Tooltip label="الكتابة">
      <Button type="button" variant="secondary" className="size-10 min-h-10 rounded-lg p-0" aria-label="الكتابة" onClick={onClick}>
        <span className="text-base font-semibold leading-none" aria-hidden="true">T</span>
      </Button>
    </Tooltip>
  );
}
