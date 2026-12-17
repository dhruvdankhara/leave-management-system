"use client";

import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAppSelector } from "@/store/hooks";
import { PaginationMeta } from "@/types/api";

type PageToken = number | "ellipsis-start" | "ellipsis-end";

function getPageTokens(currentPage: number, totalPages: number): PageToken[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  if (currentPage <= 3) {
    return [1, 2, 3, 4, "ellipsis-end", totalPages];
  }

  if (currentPage >= totalPages - 2) {
    return [
      1,
      "ellipsis-start",
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }

  return [
    1,
    "ellipsis-start",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "ellipsis-end",
    totalPages,
  ];
}

interface DataPaginationProps {
  pagination: PaginationMeta | null;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
  isLoading?: boolean;
}

export function DataPagination({
  pagination,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions,
  isLoading = false,
}: DataPaginationProps) {
  const constraintOptions = useAppSelector(
    (state) => state.constraints.data.pagination.page_size_options,
  );
  const resolvedPageSizeOptions = pageSizeOptions ?? constraintOptions;

  if (!pagination || pagination.total_items === 0) {
    return null;
  }

  const { page, page_size, total_items, total_pages, has_next, has_previous } =
    pagination;

  const startItem = (page - 1) * page_size + 1;
  const endItem = Math.min(page * page_size, total_items);
  const tokens = getPageTokens(page, total_pages);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
      <div className="text-muted-foreground flex items-center gap-3 text-sm">
        <span>
          Showing {startItem}–{endItem} of {total_items}
        </span>

        {onPageSizeChange && (
          <div className="flex items-center gap-2">
            <span>Rows</span>
            <Select
              value={String(page_size)}
              disabled={isLoading}
              onValueChange={(value) => onPageSizeChange(Number(value))}
            >
              <SelectTrigger
                size="sm"
                className="w-18"
                aria-label="Rows per page"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {resolvedPageSizeOptions.map((option) => (
                  <SelectItem key={option} value={String(option)}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <Pagination className="mx-0 w-auto">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              href="#"
              tabIndex={!has_previous || isLoading ? -1 : undefined}
              className={
                !has_previous || isLoading
                  ? "pointer-events-none opacity-50"
                  : undefined
              }
              onClick={(e) => {
                e.preventDefault();
                if (has_previous && !isLoading) {
                  onPageChange(page - 1);
                }
              }}
            />
          </PaginationItem>

          {tokens.map((token) => {
            if (token === "ellipsis-start" || token === "ellipsis-end") {
              return (
                <PaginationItem key={token}>
                  <PaginationEllipsis />
                </PaginationItem>
              );
            }

            return (
              <PaginationItem key={token}>
                <PaginationLink
                  href="#"
                  isActive={token === page}
                  className={
                    isLoading ? "pointer-events-none opacity-50" : undefined
                  }
                  onClick={(e) => {
                    e.preventDefault();
                    if (token !== page && !isLoading) {
                      onPageChange(token);
                    }
                  }}
                >
                  {token}
                </PaginationLink>
              </PaginationItem>
            );
          })}

          <PaginationItem>
            <PaginationNext
              href="#"
              tabIndex={!has_next || isLoading ? -1 : undefined}
              className={
                !has_next || isLoading
                  ? "pointer-events-none opacity-50"
                  : undefined
              }
              onClick={(e) => {
                e.preventDefault();
                if (has_next && !isLoading) {
                  onPageChange(page + 1);
                }
              }}
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
}
