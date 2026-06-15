import type { ReactNode } from "react";

export type Column<T> = {
  key: keyof T | string;
  header: ReactNode;
  render?: (row: T) => ReactNode;
};

type TableProps<T> = {
  data: T[];
  columns: Column<T>[];
};

export function Table<T extends { id: string | number }>({ data, columns }: TableProps<T>) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white shadow-sm shadow-zinc-950/5">
      <table className="min-w-full text-sm">
        <thead className="bg-teal-50/70 text-teal-900">
          <tr>
            {columns.map((column) => (
              <th key={String(column.key)} className="px-4 py-3 text-start font-medium">
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {data.map((row) => (
            <tr key={row.id} className="hover:bg-zinc-50">
              {columns.map((column) => (
                <td key={String(column.key)} className="px-4 py-3 text-zinc-700">
                  {column.render ? column.render(row) : String(row[column.key as keyof T] ?? "")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
