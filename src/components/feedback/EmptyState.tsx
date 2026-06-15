import { messages } from "@/constants/messages";
import { Button } from "@/components/ui/Button";

export function EmptyState({ title = messages.empty, actionLabel, onAction }: { title?: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-teal-200 bg-teal-50/40 p-8 text-center">
      <p className="text-sm text-zinc-600">{title}</p>
      {actionLabel ? <Button className="mt-4" onClick={onAction}>{actionLabel}</Button> : null}
    </div>
  );
}
