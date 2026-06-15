"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { FormField } from "@/components/forms/FormField";
import { userRoles } from "@/constants";
import { validateUserForm, type UserFormValues } from "@/schemas/user.schema";

type UserFormProps = {
  onSubmit: (values: UserFormValues) => void;
};

const initialValues: UserFormValues = {
  name: "",
  email: "",
  role: "",
};

export function UserForm({ onSubmit }: UserFormProps) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState(initialValues);

  function updateValue(key: keyof UserFormValues, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateUserForm(values);
    setErrors(nextErrors);

    if (Object.values(nextErrors).some(Boolean)) return;
    onSubmit(values);
    setValues(initialValues);
  }

  return (
    <form className="grid gap-4" onSubmit={handleSubmit}>
      <FormField label="الاسم" error={errors.name}>
        <Input value={values.name} onChange={(event) => updateValue("name", event.target.value)} />
      </FormField>
      <FormField label="البريد الإلكتروني" error={errors.email}>
        <Input type="email" value={values.email} onChange={(event) => updateValue("email", event.target.value)} />
      </FormField>
      <FormField label="الدور" error={errors.role}>
        <Select value={values.role} onChange={(event) => updateValue("role", event.target.value)}>
          <option value="">اختر الدور</option>
          {userRoles.map((role) => <option key={role} value={role}>{role}</option>)}
        </Select>
      </FormField>
      <Button type="submit">حفظ المستخدم</Button>
    </form>
  );
}
