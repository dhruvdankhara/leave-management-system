"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeftIcon, CheckIcon, RefreshCwIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { BulkApproveLeavesDialog } from "@/components/BulkApproveLeavesDialog";
import { BulkRejectLeavesDialog } from "@/components/BulkRejectLeavesDialog";
import { BulkSelectionBar } from "@/components/BulkSelectionBar";
import { DataPagination } from "@/components/DataPagination";
import { FilterBar } from "@/components/FilterBar";
import {
  LeaveDetailItem,
  LeaveDetailsDialog,
} from "@/components/LeaveDetailsDialog";
import { RejectLeaveDialog } from "@/components/RejectLeaveDialog";
import { StatCard } from "@/components/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useLeaveSelection } from "@/hooks/use-leave-selection";
import {
  approveLeaveApi,
  getApiErrorMessage,
  getManagerEmployeeStatsApi,
} from "@/lib/api/client";
import {
  formatDisplayDate,
  formatLeaveStatusLabel,
  formatLeaveTypeLabel,
  getStatusBadgeVariant,
} from "@/lib/leave-utils";
import { useAppSelector } from "@/store/hooks";
import { ManagerEmployeeStatsApiType } from "@/types/api";
import { LEAVE_STATUS } from "@/types/constrains";

export default function ManagerEmployeeDetailPage() {
  const params = useParams<{ id: string }>();
  const employeeId = Number(params.id);
  const {
    leave_types,
    leave_statuses,
    pagination: paginationConfig,
  } = useAppSelector((state) => state.constraints.data);

  const [data, setData] = useState<ManagerEmployeeStatsApiType | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [approvingId, setApprovingId] = useState<number | null>(null);
  const [selectedLeave, setSelectedLeave] = useState<LeaveDetailItem | null>(
    null,
  );
  const [rejectLeaveId, setRejectLeaveId] = useState<number | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [leaveTypeFilter, setLeaveTypeFilter] = useState("ALL");
  const [month, setMonth] = useState("ALL");
  const [year, setYear] = useState("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(paginationConfig.default_page_size);
  const [bulkApproveOpen, setBulkApproveOpen] = useState(false);
  const [bulkRejectOpen, setBulkRejectOpen] = useState(false);

  const employeeLeaves = useMemo(() => data?.leaves ?? [], [data?.leaves]);
  const {
    selectedLeaves,
    selectedCount,
    totalSelectable,
    hasSelectable,
    hasSelection,
    allSelected,
    isSelected,
    toggleAll,
    toggleRow,
    clearSelection,
  } = useLeaveSelection(employeeLeaves);

  const fetchStats = useCallback(async () => {
    if (!Number.isFinite(employeeId)) return;
    setIsLoading(true);
    try {
      const response = await getManagerEmployeeStatsApi(employeeId, {
        page,
        page_size: pageSize,
        search,
        status: statusFilter,
        leave_type: leaveTypeFilter,
        month,
        year,
        start_date: startDate,
        end_date: endDate,
      });
      setData(response.data);
      clearSelection();
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, "Failed to fetch employee leave statistics"),
      );
    } finally {
      setIsLoading(false);
    }
  }, [
    employeeId,
    page,
    pageSize,
    search,
    statusFilter,
    leaveTypeFilter,
    month,
    year,
    startDate,
    endDate,
    clearSelection,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchStats();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchStats]);

  async function handleApprove(leaveId: number) {
    setApprovingId(leaveId);
    try {
      const response = await approveLeaveApi(leaveId);
      if (response.success) {
        toast.success("Leave approved successfully");
        await fetchStats();
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Could not approve leave"));
    } finally {
      setApprovingId(null);
    }
  }

  const hasActiveFilters =
    Boolean(search) ||
    statusFilter !== "ALL" ||
    leaveTypeFilter !== "ALL" ||
    month !== "ALL" ||
    year !== "ALL" ||
    Boolean(startDate) ||
    Boolean(endDate);

  function handleReset() {
    setSearch("");
    setStatusFilter("ALL");
    setLeaveTypeFilter("ALL");
    setMonth("ALL");
    setYear("ALL");
    setStartDate("");
    setEndDate("");
    setPage(1);
  }

  const employee = data?.employee;
  const selectedLeaveItems: LeaveDetailItem[] = selectedLeaves.map((leave) => ({
    ...leave,
    user: employee
      ? { id: employee.id, name: employee.name, email: employee.email }
      : undefined,
  }));

  return (
    <div className={`space-y-6 ${hasSelection ? "pb-16" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col items-start gap-3">
          <Button variant="outline" size="sm" asChild>
            <Link href="/manager/employees">
              <ArrowLeftIcon />
              Back to Employees
            </Link>
          </Button>
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold">
              <span>
                {employee
                  ? employee.name
                  : isLoading
                    ? "Loading..."
                    : "Employee"}{" "}
              </span>
              <Badge
                variant={
                  employee && employee.is_active ? "default" : "destructive"
                }
                className="mt-1"
              >
                {employee && employee.is_active ? "Active" : "Inactive"}
              </Badge>
            </h1>
            {employee && (
              <p className="text-muted-foreground flex gap-2 text-sm">
                <p>{employee.email}</p>-
                <p className="flex gap-2">
                  <span>Joined Date: </span>
                  <p className="">{formatDisplayDate(employee.created_at)}</p>
                </p>
              </p>
            )}
          </div>
        </div>
        <Button variant="outline" onClick={fetchStats} disabled={isLoading}>
          <RefreshCwIcon />
          Refresh
        </Button>
      </div>

      {data && (
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <StatCard
            title="Remaining"
            value={`${data.stats.remaining_leave} / ${data.stats.annual_leave_limit}`}
          />
          <StatCard title="Used Days" value={data.stats.used_leaves} />
          <StatCard title="Approved" value={data.stats.approved_leaves} />
          <StatCard title="Pending" value={data.stats.pending_leaves} />
          <StatCard title="Rejected" value={data.stats.rejected_leaves} />
        </div>
      )}

      <div className="space-y-4">
        <h3 className="text-lg font-bold">Leave History</h3>
        <div className="space-y-4">
          <FilterBar
            search={search}
            onSearchChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            searchPlaceholder="Search reason..."
            selects={[
              {
                key: "status",
                label: "Status",
                value: statusFilter,
                options: leave_statuses,
                onChange: (value) => {
                  setStatusFilter(value);
                  setPage(1);
                },
                allLabel: "All Statuses",
              },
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

          {isLoading ? (
            <div className="py-8 text-center text-sm">Loading...</div>
          ) : !data?.leaves.length ? (
            <div className="py-8 text-center text-sm">
              No leave records found.
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">
                      <Checkbox
                        aria-label="Select all pending leave requests"
                        checked={allSelected}
                        disabled={!hasSelectable}
                        onCheckedChange={(checked) =>
                          toggleAll(checked === true)
                        }
                      />
                    </TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Dates</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Applied</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.leaves.map((leave) => {
                    const isPending = leave.status === LEAVE_STATUS.PENDING;

                    return (
                      <TableRow key={leave.id}>
                        <TableCell>
                          <Checkbox
                            aria-label="Select leave request"
                            checked={isPending && isSelected(leave.id)}
                            disabled={!isPending}
                            onCheckedChange={(checked) =>
                              toggleRow(leave.id, checked === true)
                            }
                          />
                        </TableCell>
                        <TableCell>
                          {formatLeaveTypeLabel(leave.leave_type, leave_types)}
                        </TableCell>
                        <TableCell>
                          <p>{formatDisplayDate(leave.start_date)}</p>
                          <p>{formatDisplayDate(leave.end_date)}</p>
                        </TableCell>
                        <TableCell>{leave.duration} days</TableCell>
                        <TableCell className="max-w-xs">
                          <p className="truncate">{leave.description}</p>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getStatusBadgeVariant(leave.status)}>
                            {formatLeaveStatusLabel(
                              leave.status,
                              leave_statuses,
                            )}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {formatDisplayDate(leave.created_at)}
                        </TableCell>
                        <TableCell className="text-right">
                          {isPending ? (
                            <div className="inline-flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setSelectedLeave(leave)}
                              >
                                View
                              </Button>
                              <Button
                                size="sm"
                                onClick={() => handleApprove(leave.id)}
                                disabled={approvingId === leave.id}
                              >
                                <CheckIcon className="size-3.5" />
                                {approvingId === leave.id
                                  ? "Approving..."
                                  : "Approve"}
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => setRejectLeaveId(leave.id)}
                                disabled={approvingId === leave.id}
                              >
                                <XIcon className="size-3.5" />
                                Reject
                              </Button>
                            </div>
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
                    );
                  })}
                </TableBody>
              </Table>

              <DataPagination
                pagination={data.pagination}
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

      <BulkSelectionBar
        selectedCount={selectedCount}
        totalSelectable={totalSelectable}
        onClear={clearSelection}
        actions={
          <>
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={() => setBulkApproveOpen(true)}
            >
              Approve Selected
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => setBulkRejectOpen(true)}
            >
              Reject Selected
            </Button>
          </>
        }
      />

      <BulkApproveLeavesDialog
        open={bulkApproveOpen}
        leaves={selectedLeaveItems}
        onClose={() => setBulkApproveOpen(false)}
        onApproved={fetchStats}
      />

      <BulkRejectLeavesDialog
        open={bulkRejectOpen}
        leaves={selectedLeaveItems}
        onClose={() => setBulkRejectOpen(false)}
        onRejected={fetchStats}
      />

      <LeaveDetailsDialog
        leave={selectedLeave}
        onClose={() => setSelectedLeave(null)}
      />

      <RejectLeaveDialog
        leaveId={rejectLeaveId}
        onClose={() => setRejectLeaveId(null)}
        onRejected={fetchStats}
      />
    </div>
  );
}
