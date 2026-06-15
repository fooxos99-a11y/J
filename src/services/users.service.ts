import type { User } from "@/types/common";

export const demoUsers: User[] = [
  { id: 1, name: "راشد العتيبي", email: "rashed@example.com", role: "مدير", status: "active" },
  { id: 2, name: "نورة خالد", email: "noura@example.com", role: "مشرف", status: "pending" },
  { id: 3, name: "سلمان محمد", email: "salman@example.com", role: "محرر", status: "blocked" },
];

export const usersService = {
  async list() {
    return demoUsers;
  },
};
