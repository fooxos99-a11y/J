type FinanceStatCardProps = {
  label: string;
  value: string | number;
};

export function FinanceStatCard({ label, value }: FinanceStatCardProps) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm shadow-zinc-950/5">
      <div className="text-sm font-semibold text-zinc-500">{label}</div>
      <div className="mt-2 text-2xl font-black text-zinc-950">{value}</div>
    </div>
  );
}
