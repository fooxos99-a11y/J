"use client";

import { Alert } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Checkbox } from "@/components/ui/Checkbox";
import { Dots } from "@/components/ui/Dots";
import { Drawer } from "@/components/ui/Drawer";
import { Dropdown } from "@/components/ui/Dropdown";
import { DropdownItem } from "@/components/ui/DropdownItem";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { Radio } from "@/components/ui/Radio";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { Switch } from "@/components/ui/Switch";
import { Tabs } from "@/components/ui/Tabs";
import { Textarea } from "@/components/ui/Textarea";
import { Toast } from "@/components/ui/Toast";
import { Tooltip } from "@/components/ui/Tooltip";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { UserForm } from "@/components/forms/UserForm";
import { UsersTable } from "@/components/tables/UsersTable";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { useDisclosure } from "@/hooks/useDisclosure";
import { demoUsers } from "@/services/users.service";

export default function ComponentsPage() {
  const modal = useDisclosure();
  const drawer = useDisclosure();
  const toast = useDisclosure();

  return (
    <DashboardLayout>
      <div className="grid gap-6">
        <section>
          <h1 className="text-2xl font-black text-zinc-950">معرض المكونات</h1>
        </section>

        <Card>
          <CardTitle>الأزرار</CardTitle>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button>حفظ</Button>
            <Button variant="secondary">إلغاء</Button>
            <Button variant="danger">حذف</Button>
            <Button variant="ghost">عرض</Button>
            <Button disabled>غير مفعل</Button>
          </div>
        </Card>

        <Card>
          <CardTitle>حقول الإدخال</CardTitle>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Input placeholder="اكتب الاسم" />
            <Select defaultValue="admin">
              <option value="admin">مدير</option>
              <option value="manager">مشرف</option>
            </Select>
            <Textarea className="sm:col-span-2" placeholder="اكتب الملاحظات" />
            <label className="flex items-center gap-2 text-sm font-medium"><Checkbox /> خيار متعدد</label>
            <label className="flex items-center gap-2 text-sm font-medium"><Radio name="preview" defaultChecked /> خيار واحد</label>
            <label className="flex items-center gap-2 text-sm font-medium"><Switch /> تفعيل</label>
          </div>
        </Card>

        <Card>
          <CardTitle>التحميل</CardTitle>
          <div className="mt-4 flex flex-wrap items-center gap-6">
            <Dots />
            <Dots />
            <Dots />
            <Dots />
            <Button variant="secondary" aria-label="جاري الحفظ">
              <Dots />
            </Button>
            <Button variant="secondary" aria-label="جاري المعالجة">
              <Dots />
            </Button>
          </div>
        </Card>

        <Card>
          <CardTitle>التنبيهات والحالات</CardTitle>
          <div className="mt-4 grid gap-4">
            <Alert tone="info">تنبيه معلوماتي</Alert>
            <Alert tone="success">تمت العملية بنجاح</Alert>
            <ErrorState />
            <div className="flex flex-wrap items-center gap-4">
              <Skeleton className="h-10 w-48" />
              <Badge tone="blue">وسم</Badge>
              <Avatar name="راشد العتيبي" />
            </div>
            <EmptyState title="لا توجد نتائج" actionLabel="إضافة" />
          </div>
        </Card>

        <Card>
          <CardTitle>النوافذ والقوائم</CardTitle>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button onClick={modal.onOpen}>فتح نافذة</Button>
            <Button variant="secondary" onClick={drawer.onOpen}>فتح الدرج</Button>
            <Button variant="ghost" onClick={toast.onOpen}>إظهار إشعار</Button>
            <Dropdown label="قائمة">
              <DropdownItem>الملف الشخصي</DropdownItem>
              <DropdownItem>الإعدادات</DropdownItem>
            </Dropdown>
            <Tooltip label="نص توضيحي">
              <Button variant="secondary">مرر هنا</Button>
            </Tooltip>
          </div>
        </Card>

        <Card>
          <CardTitle>التبويبات والجداول</CardTitle>
          <div className="mt-4">
            <Tabs
              tabs={[
                { label: "الجدول", value: "table", content: <UsersTable users={demoUsers} /> },
                { label: "النموذج", value: "form", content: <UserForm onSubmit={toast.onOpen} /> },
              ]}
            />
          </div>
          <div className="mt-4">
            <Pagination page={1} totalPages={5} onPageChange={() => undefined} />
          </div>
        </Card>

        <Modal open={modal.open} title="معاينة النافذة">
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={modal.onClose}>إلغاء</Button>
            <Button onClick={modal.onClose}>حفظ</Button>
          </div>
        </Modal>

        <Drawer open={drawer.open} title="معاينة الدرج" onClose={drawer.onClose}>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={drawer.onClose}>إلغاء</Button>
            <Button onClick={drawer.onClose}>حفظ</Button>
          </div>
        </Drawer>

        <Toast message="تم تنفيذ العملية بنجاح" open={toast.open} onClose={toast.onClose} />
      </div>
    </DashboardLayout>
  );
}
