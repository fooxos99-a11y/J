export type Status = "active" | "pending" | "blocked";

export type NavItem = {
  label: string;
  href: string;
};

export type User = {
  id: number;
  name: string;
  email: string;
  role: string;
  status: Status;
};

export type ApiResponse<T> = {
  data: T;
  message?: string;
};
