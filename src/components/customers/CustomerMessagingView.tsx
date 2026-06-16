"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Checkbox } from "@/components/ui/Checkbox";
import { Spinner } from "@/components/ui/Spinner";
import { Table } from "@/components/ui/Table";
import { Textarea } from "@/components/ui/Textarea";
import { WhatsAppConnectionCard } from "@/components/customers/WhatsAppConnectionCard";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { customersService, fillCustomerMessage } from "@/services/customers.service";
import type { Customer, CustomerMessageChannel } from "@/types/customers";

type CustomerMessagingViewProps = {
  channel: CustomerMessageChannel;
};

export function CustomerMessagingView({ channel }: CustomerMessagingViewProps) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [message, setMessage] = useState("مرحباً {name}، شكراً لدعمك. مبلغ التبرع: {donation_amount} ريال.");
  const [notice, setNotice] = useState("");
  const [noticeTone, setNoticeTone] = useState<"success" | "error">("success");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const title = channel === "whatsapp" ? "الإرسال عبر الواتس" : "الإرسال عبر الرسالة النصية";
  const selectedCustomers = useMemo(() => customers.filter((customer) => selectedIds.includes(customer.id)), [customers, selectedIds]);
  const previewCustomer = selectedCustomers[0] ?? customers[0];

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      setCustomers(await customersService.getCustomers());
    } catch (error) {
      setNoticeTone("error");
      setNotice(error instanceof Error ? error.message : "تعذر تحميل العملاء");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadCustomers();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadCustomers]);

  function toggleCustomer(id: string) {
    setSelectedIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  function toggleAll() {
    setSelectedIds((current) => current.length === customers.length ? [] : customers.map((customer) => customer.id));
  }

  async function sendMessages() {
    if (!selectedCustomers.length) {
      setNoticeTone("error");
      setNotice("اختر عميل واحد على الأقل");
      return;
    }
    if (!message.trim()) {
      setNoticeTone("error");
      setNotice("اكتب نص الرسالة");
      return;
    }

    try {
      setSending(true);
      const result = await customersService.sendMessages(channel, selectedCustomers, message);
      setNoticeTone("success");
      setNotice(channel === "whatsapp" ? `تمت إضافة ${result.queued} رسالة إلى طابور الواتساب` : `تم تجهيز ${result.queued} رسالة نصية في السجل`);
    } catch (error) {
      setNoticeTone("error");
      setNotice(error instanceof Error ? error.message : "تعذر تجهيز الرسائل");
    } finally {
      setSending(false);
    }
  }

  return (
    <DashboardLayout>
      <Card className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>{title}</CardTitle>
        </div>
        {notice ? <Alert tone={noticeTone}>{notice}</Alert> : null}
        {loading ? (
          <div className="grid min-h-52 place-items-center">
            <Spinner />
          </div>
        ) : (
          <>
            {channel === "whatsapp" ? <WhatsAppConnectionCard /> : null}
            <div className="grid gap-3 lg:grid-cols-[1fr_1fr]">
              <label className="grid gap-1 text-sm font-semibold text-zinc-700">
                نص الرسالة
                <Textarea value={message} onChange={(event) => setMessage(event.target.value)} />
              </label>
              <div className="rounded-xl border border-zinc-100 bg-zinc-50 p-3 text-sm text-zinc-700">
                <strong className="mb-2 block text-zinc-900">معاينة</strong>
                <p className="whitespace-pre-wrap">{previewCustomer ? fillCustomerMessage(message, previewCustomer) : message}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-zinc-700">
                <Checkbox checked={customers.length > 0 && selectedIds.length === customers.length} onChange={toggleAll} />
                تحديد الكل
              </label>
              <Button onClick={sendMessages} disabled={sending}>{sending ? "جاري التجهيز" : "إرسال"}</Button>
            </div>

            <Table<Customer>
              data={customers}
              columns={[
                { key: "select", header: "", render: (row) => <Checkbox checked={selectedIds.includes(row.id)} onChange={() => toggleCustomer(row.id)} /> },
                { key: "name", header: "الاسم" },
                { key: "phone", header: "رقم الجوال" },
                { key: "donation_amount", header: "مبلغ التبرع", render: (row) => row.donation_amount ? `${row.donation_amount} ريال` : "-" },
              ]}
            />
          </>
        )}
      </Card>
    </DashboardLayout>
  );
}
