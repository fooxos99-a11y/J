"use client";

import type { ReactNode } from "react";
import { useRef } from "react";
import { Button } from "@/components/ui/Button";
import { PenToolMenu } from "@/components/documents/PenToolMenu";
import { TextToolButton } from "@/components/documents/TextToolButton";
import { Select } from "@/components/ui/Select";
import { Tooltip } from "@/components/ui/Tooltip";

type DocumentToolbarProps = {
  onCommand: (command: string, value?: string) => void;
  onFont: (font: string) => void;
  onFontSize: (size: string) => void;
  textColor: string;
  onImage: () => void;
  onTable: () => void;
  penActive: boolean;
  penWidth: number;
  onPenActiveChange: (active: boolean) => void;
  onPenWidthChange: (width: number) => void;
  templateMenu: ReactNode;
  canUndo: boolean;
  canRedo: boolean;
};

function ToolButton({ label, onClick, children, disabled = false }: { label: string; onClick: () => void; children: string; disabled?: boolean }) {
  return (
    <Tooltip label={label}>
      <Button type="button" variant="secondary" disabled={disabled} className="size-10 min-h-10 rounded-lg p-0 text-base leading-none" aria-label={label} onClick={onClick}>
        <span aria-hidden="true">{children}</span>
      </Button>
    </Tooltip>
  );
}

export function DocumentToolbar({ onCommand, onFont, onFontSize, textColor, onImage, onTable, penActive, penWidth, onPenActiveChange, onPenWidthChange, templateMenu, canUndo, canRedo }: DocumentToolbarProps) {
  const colorRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="documents-toolbar sticky top-[73px] z-20 flex flex-col gap-2 rounded-xl border border-zinc-200 bg-white p-2 shadow-sm sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-1">
      <ToolButton label="تراجع" disabled={!canUndo} onClick={() => onCommand("undo")}>↶</ToolButton>
      <ToolButton label="إعادة" disabled={!canRedo} onClick={() => onCommand("redo")}>↷</ToolButton>
      <span className="mx-1 h-8 w-px bg-zinc-200" />
      <ToolButton label="عريض" onClick={() => onCommand("bold")}>B</ToolButton>
      <TextToolButton onClick={() => onPenActiveChange(false)} />
      <ToolButton label="مائل" onClick={() => onCommand("italic")}>I</ToolButton>
      <ToolButton label="تحته خط" onClick={() => onCommand("underline")}>U</ToolButton>
      <Tooltip label="الخط">
        <Select className="h-10 w-28 rounded-lg" defaultValue="Arial" onChange={(event) => onFont(event.target.value)}>
          <option value="Arial">Arial</option>
          <option value="Tahoma">Tahoma</option>
          <option value="Times New Roman">Times</option>
          <option value="Cairo">Cairo</option>
        </Select>
      </Tooltip>
      <Tooltip label="حجم الخط">
        <Select className="h-10 w-20 rounded-lg" defaultValue="16" onChange={(event) => onFontSize(event.target.value)}>
          {["10", "12", "14", "16", "18", "24", "32"].map((size) => <option key={size} value={size}>{size}</option>)}
        </Select>
      </Tooltip>
      <Tooltip label="لون النص">
        <Button type="button" variant="secondary" className="size-10 min-h-10 rounded-lg p-0" aria-label="لون النص" onClick={() => colorRef.current?.click()}>
          <span aria-hidden="true" className="grid place-items-center text-sm font-black leading-none">
            A
            <span className="mt-0.5 h-1 w-4 rounded-full" style={{ backgroundColor: textColor }} />
          </span>
        </Button>
      </Tooltip>
      <input
        ref={colorRef}
        className="sr-only"
        type="color"
        value={textColor}
        onChange={(event) => {
          onCommand("foreColor", event.target.value);
        }}
      />
      <span className="mx-1 h-8 w-px bg-zinc-200" />
      <ToolButton label="يمين" onClick={() => onCommand("justifyRight")}>⇥</ToolButton>
      <ToolButton label="وسط" onClick={() => onCommand("justifyCenter")}>≡</ToolButton>
      <ToolButton label="يسار" onClick={() => onCommand("justifyLeft")}>⇤</ToolButton>
      <ToolButton label="ترقيم" onClick={() => onCommand("insertOrderedList")}>1.</ToolButton>
      <PenToolMenu active={penActive} width={penWidth} onActiveChange={onPenActiveChange} onWidthChange={onPenWidthChange} />
      <span className="mx-1 h-8 w-px bg-zinc-200" />
      <ToolButton label="جدول" onClick={onTable}>▦</ToolButton>
      <ToolButton label="صورة" onClick={onImage}>▧</ToolButton>
      </div>
      <div className="w-full shrink-0 sm:w-48">{templateMenu}</div>
    </div>
  );
}
