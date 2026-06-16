"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { IconButton } from "@/components/ui/IconButton";
import { Spinner } from "@/components/ui/Spinner";
import { Table } from "@/components/ui/Table";
import { ConfirmModal } from "@/components/feedback/ConfirmModal";
import { CustomerFormModal } from "@/components/customers/CustomerFormModal";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { customersService } from "@/services/customers.service";
import type { Customer } from "@/types/customers";

const sourceLabels = {
  manual: "يدوي",
  donation: "تبرع",
  supporter: "داعم",
};

export function CustomersDataView() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [deleteCustomer, setDeleteCustomer] = useState<Customer | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"success" | "error">("error");

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      setCustomers(await customersService.getCustomers());
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر تحميل العملاء");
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

  function openNewCustomer() {
    setSelectedCustomer(null);
    setModalOpen(true);
  }

  function openEditCustomer(customer: Customer) {
    setSelectedCustomer(customer);
    setModalOpen(true);
  }

  async function confirmDeleteCustomer() {
    if (!deleteCustomer) return;
    try {
      await customersService.deleteCustomer(deleteCustomer.id);
      setDeleteCustomer(null);
      setMessageTone("success");
      setMessage("تم حذف العميل");
      await loadCustomers();
    } catch (error) {
      setMessageTone("error");
      setMessage(error instanceof Error ? error.message : "تعذر حذف العميل");
    }
  }

  return (
    <DashboardLayout>
      <Card className="grid gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>بيانات العملاء</CardTitle>
          <Button onClick={openNewCustomer}>إضافة عميل</Button>
        </div>
        {message ? <Alert tone={messageTone}>{message}</Alert> : null}
        {loading ? (
          <div className="grid min-h-52 place-items-center">
            <Spinner />
          </div>
        ) : (
          <Table<Customer>
            data={customers}
            columns={[
              { key: "name", header: "الاسم" },
              { key: "phone", header: "رقم الجوال" },
              { key: "donation_amount", header: "مبلغ التبرع", render: (row) => row.donation_amount ? `${row.donation_amount} ريال` : "-" },
              { key: "source", header: "المصدر", render: (row) => sourceLabels[row.source] },
              {
                key: "actions",
                header: "الإجراء",
                render: (row) => (
                  <div className="flex gap-1">
                    <IconButton aria-label="تعديل" title="تعديل" onClick={() => openEditCustomer(row)}>
                      <svg className="size-4 text-teal-700" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path d="M4 20h4l10.5-10.5a2.8 2.8 0 0 0-4-4L4 16v4Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                        <path d="m13.5 6.5 4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                      </svg>
                    </IconButton>
                    <IconButton aria-label="حذف" title="حذف" className="hover:bg-rose-50" onClick={() => setDeleteCustomer(row)}>
                      <svg className="size-4 text-rose-600" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path d="M5 7h14M10 11v6M14 11v6M9 7l1-2h4l1 2M7 7l1 13h8l1-13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </IconButton>
                  </div>
                ),
              },
            ]}
          />
        )}
      </Card>
      <CustomerFormModal open={modalOpen} customer={selectedCustomer} onClose={() => setModalOpen(false)} onSaved={loadCustomers} />
      <ConfirmModal
        open={Boolean(deleteCustomer)}
        title={deleteCustomer ? `حذف العميل ${deleteCustomer.name}` : "حذف العميل"}
        onConfirm={confirmDeleteCustomer}
        onClose={() => setDeleteCustomer(null)}
      />
    </DashboardLayout>
  );
}
