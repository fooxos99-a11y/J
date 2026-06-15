import { isEmail, isRequired } from "@/utils/validators";

export type UserFormValues = {
  name: string;
  email: string;
  role: string;
};

export function validateUserForm(values: UserFormValues) {
  return {
    name: isRequired(values.name) ? "" : "الاسم مطلوب",
    email: isEmail(values.email) ? "" : "البريد الإلكتروني غير صحيح",
    role: isRequired(values.role) ? "" : "الدور مطلوب",
  };
}
