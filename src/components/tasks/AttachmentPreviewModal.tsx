"use client";

import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import type { TaskAttachment } from "@/types/tasks";

type AttachmentPreviewModalProps = {
  attachment: TaskAttachment | null;
  onClose: () => void;
  actionLabel?: string;
  actionDisabled?: boolean;
  onAction?: () => void;
};

function canPreviewImage(type?: string | null) {
  return Boolean(type?.startsWith("image/"));
}

function canPreviewPdf(type?: string | null) {
  return type === "application/pdf";
}

function canPreviewVideo(type?: string | null) {
  return Boolean(type?.startsWith("video/"));
}

export function AttachmentPreviewModal({ attachment, onClose, actionLabel = "تحميل", actionDisabled = false, onAction }: AttachmentPreviewModalProps) {
  return (
    <Modal open={Boolean(attachment)} title="معاينة المرفق">
      {attachment ? (
        <div className="grid gap-4">
          {canPreviewVideo(attachment.file_type) && attachment.signed_url ? (
            <video src={attachment.signed_url} className="max-h-[60vh] w-full rounded-xl border border-zinc-200" controls />
          ) : null}
          {(canPreviewImage(attachment.file_type) || canPreviewPdf(attachment.file_type)) && attachment.signed_url ? (
            <object data={attachment.signed_url} className="h-[60vh] w-full rounded-xl border border-zinc-200" aria-label="معاينة المرفق" />
          ) : null}
          {!canPreviewImage(attachment.file_type) && !canPreviewPdf(attachment.file_type) && !canPreviewVideo(attachment.file_type) ? (
            <div className="rounded-xl bg-zinc-50 p-4 text-sm text-zinc-600">هذا النوع غير قابل للمعاينة المباشرة.</div>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>إلغاء</Button>
            {attachment.signed_url || onAction ? (
              <Button
                onClick={onAction ?? (() => attachment.signed_url && window.open(attachment.signed_url, "_blank", "noopener,noreferrer"))}
                disabled={actionDisabled}
              >
                {actionLabel}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
