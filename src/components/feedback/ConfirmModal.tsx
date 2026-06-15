"use client";

import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

type ConfirmModalProps = {
  open: boolean;
  title: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmModal({ open, title, confirmText = "حذف", cancelText = "إلغاء", onConfirm, onClose }: ConfirmModalProps) {
  return (
    <Modal open={open} title={title} size="sm">
      <div className="flex flex-col-reverse justify-end gap-2 sm:flex-row">
        <Button type="button" variant="secondary" onClick={onClose}>{cancelText}</Button>
        <Button type="button" variant="danger" onClick={onConfirm}>{confirmText}</Button>
      </div>
    </Modal>
  );
}
