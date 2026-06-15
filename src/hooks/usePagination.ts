"use client";

import { useMemo, useState } from "react";
import { paginationDefaults } from "@/constants";

export function usePagination<T>(items: T[], pageSize = paginationDefaults.pageSize) {
  const [page, setPage] = useState(paginationDefaults.page);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));

  const paginatedItems = useMemo(() => {
    const start = (page - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, page, pageSize]);

  return { page, setPage, totalPages, paginatedItems };
}
