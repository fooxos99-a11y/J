import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Table, type Column } from "@/components/ui/Table";
import type { Status, User } from "@/types/common";

const statusTone: Record<Status, "green" | "yellow" | "red"> = {
  active: "green",
  pending: "yellow",
  blocked: "red",
};

const statusLabel: Record<Status, string> = {
  active: "نشط",
  pending: "بانتظار",
  blocked: "محظور",
};

const columns: Column<User>[] = [
  {
    key: "name",
    header: "المستخدم",
    render: (user) => (
      <div className="flex items-center gap-3">
        <Avatar name={user.name} />
        <div>
          <p className="font-medium text-zinc-900">{user.name}</p>
          <p className="text-xs text-zinc-500">{user.email}</p>
        </div>
      </div>
    ),
  },
  { key: "role", header: "الدور" },
  {
    key: "status",
    header: "الحالة",
    render: (user) => <Badge tone={statusTone[user.status]}>{statusLabel[user.status]}</Badge>,
  },
];

export function UsersTable({ users }: { users: User[] }) {
  return <Table data={users} columns={columns} />;
}
