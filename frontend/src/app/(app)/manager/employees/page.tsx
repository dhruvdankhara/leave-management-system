"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { RefreshCwIcon } from "lucide-react";
import { toast } from "sonner";
import { DataPagination } from "@/components/DataPagination";
import { FilterBar } from "@/components/FilterBar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getApiErrorMessage, getManagerEmployeesApi } from "@/lib/api/client";
import { formatDisplayDate } from "@/lib/leave-utils";
import { useAppSelector } from "@/store/hooks";
import { ManagerEmployeeType, PaginationMeta } from "@/types/api";

export default function ManagerEmployeesPage() {
  const { user_statuses, pagination: paginationConfig } = useAppSelector(
    (state) => state.constraints.data,
  );

  const [employees, setEmployees] = useState<ManagerEmployeeType[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isActiveFilter, setIsActiveFilter] = useState("ALL");
  const [month, setMonth] = useState("ALL");
  const [year, setYear] = useState("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(paginationConfig.default_page_size);

  const fetchEmployees = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await getManagerEmployeesApi({
        page,
        page_size: pageSize,
        search,
        is_active: isActiveFilter,
        month,
        year,
        start_date: startDate,
        end_date: endDate,
      });
      setEmployees(response.data?.employees ?? []);
      setPagination(response.data?.pagination ?? null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to fetch employees"));
    } finally {
      setIsLoading(false);
    }
  }, [page, pageSize, search, isActiveFilter, month, year, startDate, endDate]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchEmployees();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchEmployees]);

  const hasActiveFilters =
    Boolean(search) ||
    isActiveFilter !== "ALL" ||
    month !== "ALL" ||
    year !== "ALL" ||
    Boolean(startDate) ||
    Boolean(endDate);

  function handleReset() {
    setSearch("");
    setIsActiveFilter("ALL");
    setMonth("ALL");
    setYear("ALL");
    setStartDate("");
    setEndDate("");
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Employees</h1>
        <Button variant="outline" onClick={fetchEmployees} disabled={isLoading}>
          <RefreshCwIcon className={`${isLoading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <FilterBar
        search={search}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        searchPlaceholder="Search name or email..."
        selects={[
          {
            key: "is_active",
            label: "Status",
            value: isActiveFilter,
            options: user_statuses,
            onChange: (value) => {
              setIsActiveFilter(value);
              setPage(1);
            },
            allLabel: "All Statuses",
          },
        ]}
        month={month}
        onMonthChange={(value) => {
          setMonth(value);
          setPage(1);
        }}
        year={year}
        onYearChange={(value) => {
          setYear(value);
          setPage(1);
        }}
        startDate={startDate}
        endDate={endDate}
        onDateRangeChange={(start, end) => {
          setStartDate(start);
          setEndDate(end);
          setPage(1);
        }}
        onReset={handleReset}
        hasActiveFilters={hasActiveFilters}
      />

      <div>
        {isLoading ? (
          <div className="py-10 text-center text-sm">Loading...</div>
        ) : employees.length === 0 ? (
          <div className="py-10 text-center text-sm">No employees found.</div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employees.map((employee) => (
                  <TableRow key={employee.id}>
                    <TableCell className="font-bold">{employee.id}</TableCell>
                    <TableCell className="font-semibold">
                      <Link
                        href={`/manager/employees/${employee.id}`}
                        className="hover:underline"
                      >
                        {employee.name}
                      </Link>
                    </TableCell>
                    <TableCell>{employee.email}</TableCell>
                    <TableCell>
                      <Badge
                        variant={employee.is_active ? "default" : "destructive"}
                      >
                        {employee.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {formatDisplayDate(employee.created_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/manager/employees/${employee.id}`}>
                          View Details
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <DataPagination
              pagination={pagination}
              onPageChange={setPage}
              onPageSizeChange={(nextPageSize) => {
                setPageSize(nextPageSize);
                setPage(1);
              }}
              isLoading={isLoading}
            />
          </>
        )}
      </div>
    </div>
  );
}
