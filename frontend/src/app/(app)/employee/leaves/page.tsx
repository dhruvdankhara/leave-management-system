"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { PlusIcon, RefreshCwIcon } from "lucide-react";
import { toast } from "sonner";
import { CancelLeaveDialog } from "@/components/CancelLeaveDialog";
import { DataPagination } from "@/components/DataPagination";
import { FilterBar } from "@/components/FilterBar";
import {
  LeaveDetailItem,
  LeaveDetailsDialog,
} from "@/components/LeaveDetailsDialog";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getApiErrorMessage, getEmployeeLeavesApi } from "@/lib/api/client";
import {
  formatDisplayDate,
  formatLeaveStatusLabel,
  formatLeaveTypeLabel,
  getStatusBadgeVariant,
} from "@/lib/leave-utils";
import { useAppSelector } from "@/store/hooks";
import { EmployeeLeaveType, PaginationMeta } from "@/types/api";
import { LEAVE_STATUS } from "@/types/constrains";

export default function EmployeeLeavesPage() {
  const {
    leave_types,
    leave_statuses,
    pagination: paginationConfig,
  } = useAppSelector((state) => state.constraints.data);

  const [leaves, setLeaves] = useState<EmployeeLeaveType[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedLeave, setSelectedLeave] = useState<LeaveDetailItem | null>(
    null,
  );
  const [cancelLeaveId, setCancelLeaveId] = useState<number | null>(null);

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [leaveTypeFilter, setLeaveTypeFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [month, setMonth] = useState("ALL");
  const [year, setYear] = useState("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(paginationConfig.default_page_size);

  const fetchLeaves = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await getEmployeeLeavesApi({
        page,
        page_size: pageSize,
        status: statusFilter,
        leave_type: leaveTypeFilter,
        search,
        month,
        year,
        start_date: startDate,
        end_date: endDate,
      });
      setLeaves(response.data?.leaves ?? []);
      setPagination(response.data?.pagination ?? null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to load leaves"));
    } finally {
      setIsLoading(false);
    }
  }, [
    page,
    pageSize,
    statusFilter,
    leaveTypeFilter,
    search,
    month,
    year,
    startDate,
    endDate,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchLeaves();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchLeaves]);

  const hasActiveFilters =
    statusFilter !== "ALL" ||
    leaveTypeFilter !== "ALL" ||
    Boolean(search) ||
    month !== "ALL" ||
    year !== "ALL" ||
    Boolean(startDate) ||
    Boolean(endDate);

  function handleReset() {
    setStatusFilter("ALL");
    setLeaveTypeFilter("ALL");
    setSearch("");
    setMonth("ALL");
    setYear("ALL");
    setStartDate("");
    setEndDate("");
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">My Leaves</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={fetchLeaves} disabled={isLoading}>
            <RefreshCwIcon />
            Refresh
          </Button>
          <Button asChild>
            <Link href="/employee/apply">
              <PlusIcon />
              Apply for Leave
            </Link>
          </Button>
        </div>
      </div>

      <Tabs
        value={statusFilter}
        onValueChange={(value) => {
          setStatusFilter(value);
          setPage(1);
        }}
      >
        <TabsList>
          <TabsTrigger value="ALL">All</TabsTrigger>
          {leave_statuses.map((s) => (
            <TabsTrigger key={s.value} value={s.value}>
              {s.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <FilterBar
        search={search}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        searchPlaceholder="Search reason..."
        selects={[
          {
            key: "leave_type",
            label: "Leave Type",
            value: leaveTypeFilter,
            options: leave_types,
            onChange: (value) => {
              setLeaveTypeFilter(value);
              setPage(1);
            },
            allLabel: "All Types",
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
        ) : leaves.length === 0 ? (
          <div className="py-10 text-center text-sm">
            No leave requests found.
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Dates</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Applied On</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {leaves.map((leave) => (
                  <TableRow key={leave.id}>
                    <TableCell className="font-bold">
                      <button
                        type="button"
                        onClick={() => setSelectedLeave(leave)}
                        className="hover:underline"
                      >
                        {leave.id}
                      </button>
                    </TableCell>
                    <TableCell>
                      {formatLeaveTypeLabel(leave.leave_type, leave_types)}
                    </TableCell>
                    <TableCell>
                      <p>{formatDisplayDate(leave.start_date)}</p>
                      <p>{formatDisplayDate(leave.end_date)}</p>
                    </TableCell>
                    <TableCell>{leave.duration} days </TableCell>
                    <TableCell className="max-w-xs truncate">
                      {leave.description}
                    </TableCell>
                    <TableCell>
                      <Badge variant={getStatusBadgeVariant(leave.status)}>
                        {formatLeaveStatusLabel(leave.status, leave_statuses)}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatDisplayDate(leave.created_at)}</TableCell>
                    <TableCell className="text-right">
                      {leave.status === LEAVE_STATUS.PENDING ? (
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => setCancelLeaveId(leave.id)}
                        >
                          Cancel
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedLeave(leave)}
                        >
                          View
                        </Button>
                      )}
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

      <LeaveDetailsDialog
        leave={selectedLeave}
        onClose={() => setSelectedLeave(null)}
      />

      <CancelLeaveDialog
        leaveId={cancelLeaveId}
        onClose={() => setCancelLeaveId(null)}
        onCancelled={fetchLeaves}
      />
    </div>
  );
}
