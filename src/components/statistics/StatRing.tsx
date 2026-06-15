import { cn } from "@/lib/cn";

type StatRingProps = {
  label: string;
  value: number;
};

function getTone(value: number) {
  if (value >= 80) {
    return {
      color: "#21e84a",
      colorTo: "#35f45b",
      text: "text-emerald-700",
      soft: "from-emerald-50/70 to-white",
      border: "border-emerald-100",
      shadow: "shadow-emerald-900/10",
    };
  }
  if (value >= 60) {
    return {
      color: "#a16207",
      colorTo: "#ca8a04",
      text: "text-yellow-700",
      soft: "from-yellow-50/70 to-white",
      border: "border-yellow-100",
      shadow: "shadow-yellow-900/10",
    };
  }
  if (value >= 40) {
    return {
      color: "#c2410c",
      colorTo: "#ea580c",
      text: "text-orange-700",
      soft: "from-orange-50/70 to-white",
      border: "border-orange-100",
      shadow: "shadow-orange-900/10",
    };
  }
  return {
    color: "#b91c1c",
    colorTo: "#dc2626",
    text: "text-red-700",
    soft: "from-red-50/70 to-white",
    border: "border-red-100",
    shadow: "shadow-red-900/10",
  };
}

export function StatRing({ label, value }: StatRingProps) {
  const safeValue = Math.min(100, Math.max(0, Math.round(value)));
  const tone = getTone(safeValue);
  const degrees = safeValue * 3.6;

  return (
    <div className={cn("grid justify-items-center gap-3 rounded-2xl border bg-gradient-to-b p-4 shadow-sm", tone.border, tone.soft)}>
      <div className={cn("relative grid size-28 place-items-center rounded-full shadow-xl sm:size-32", tone.shadow)}>
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background: `conic-gradient(from 180deg, ${tone.color} 0deg, ${tone.colorTo} ${degrees}deg, #edf2f7 ${degrees}deg 360deg)`,
            boxShadow: "inset 0 2px 7px rgba(255,255,255,0.72), inset 0 -5px 9px rgba(15,23,42,0.04)",
          }}
        />
        <div
          className="absolute rounded-full bg-white"
          style={{
            inset: "18%",
            boxShadow: "0 8px 18px rgba(15,23,42,0.08), inset 0 2px 7px rgba(15,23,42,0.06)",
          }}
        />
        <span className={cn("relative text-xl font-black", tone.text)}>{safeValue}%</span>
      </div>
      <span className="text-center text-sm font-black text-zinc-700">{label}</span>
    </div>
  );
}
