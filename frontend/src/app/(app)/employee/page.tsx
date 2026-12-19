"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRightIcon, PlusIcon, RefreshCwIcon } from "lucide-react";
import { toast } from "sonner";
import { BulkCancelLeavesDialog } from "@/components/BulkCancelLeavesDialog";
import { BulkSelectionBar } from "@/components/BulkSelectionBar";
import { CancelLeaveDialog } from "@/components/CancelLeaveDialog";
import { FilterBar } from "@/components/FilterBar";
import {
  LeaveDetailItem,
  LeaveDetailsDialog,
} from "@/components/LeaveDetailsDialog";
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
import { getApiErrorMessage, getEmployeeDashboardApi } from "@/lib/api/client";
import {
  formatDisplayDate,
  formatLeaveStatusLabel,
  formatLeaveTypeLabel,
  getStatusBadgeVariant,
} from "@/lib/leave-utils";
import { useAppSelector } from "@/store/hooks";
import { EmployeeDashboardType } from "@/types/api";
import { LEAVE_STATUS } from "@/types/constrains";

export default function EmployeeDashboardPage() {
  const { leave_types, leave_statuses, annual_leave_limit } = useAppSelector(
    (state) => state.constraints.data,
  );

  const [dashboard, setDashboard] = useState<EmployeeDashboardType | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [selectedLeave, setSelectedLeave] = useState<LeaveDetailItem | null>(
    null,
  );
  const [cancelLeave, setCancelLeave] = useState<LeaveDetailItem | null>(null);
  const [bulkCancelOpen, setBulkCancelOpen] = useState(false);

  const [month, setMonth] = useState("ALL");
  const [year, setYear] = useState("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const recentLeaves = useMemo(
    () => dashboard?.recent_leaves ?? [],
    [dashboard?.recent_leaves],
  );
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
  } = useLeaveSelection(recentLeaves);

  const fetchDashboard = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await getEmployeeDashboardApi({
        month,
        year,
        start_date: startDate,
        end_date: endDate,
      });
      setDashboard(response.data);
      clearSelection();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to load dashboard."));
    } finally {
      setIsLoading(false);
    }
  }, [month, year, startDate, endDate, clearSelection]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchDashboard();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchDashboard]);

  const hasActiveFilters =
    month !== "ALL" || year !== "ALL" || Boolean(startDate) || Boolean(endDate);

  function handleReset() {
    setMonth("ALL");
    setYear("ALL");
    setStartDate("");
    setEndDate("");
  }

  return (
    <div className={`space-y-6 ${hasSelection ? "pb-16" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Employee Dashboard</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={fetchDashboard}
            disabled={isLoading}
          >
            <RefreshCwIcon className={`${isLoading ? "animate-spin" : ""}`} />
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

      <FilterBar
        month={month}
        onMonthChange={setMonth}
        year={year}
        onYearChange={setYear}
        startDate={startDate}
        endDate={endDate}
        onDateRangeChange={(start, end) => {
          setStartDate(start);
          setEndDate(end);
        }}
        onReset={handleReset}
        hasActiveFilters={hasActiveFilters}
      />

      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard
          title="Remaining Leave"
          value={`${dashboard?.remaining_leave ?? 0} / ${dashboard?.annual_leave_limit ?? annual_leave_limit}`}
          isLoading={isLoading}
        />
        <StatCard
          title="Used Days"
          value={dashboard?.used_leaves ?? 0}
          isLoading={isLoading}
        />
        <StatCard
          title="Approved"
          value={dashboard?.approved_leaves ?? 0}
          isLoading={isLoading}
        />
        <StatCard
          title="Pending"
          value={dashboard?.pending_leaves ?? 0}
          isLoading={isLoading}
        />
        <StatCard
          title="Rejected"
          value={dashboard?.rejected_leaves ?? 0}
          isLoading={isLoading}
        />
      </div>

      <div className="space-y-4">
        <div className="flex flex-row items-center justify-between gap-2">
          <h3>Recent Leave Requests</h3>
          <Button variant="ghost" size="sm" className="hover:underline" asChild>
            <Link href="/employee/leaves">
              View all leaves
              <ArrowRightIcon />
            </Link>
          </Button>
        </div>
        <div>
          {isLoading ? (
            <div className="text-muted-foreground py-6 text-center text-sm">
              Loading...
            </div>
          ) : !dashboard?.recent_leaves.length ? (
            <div className="text-muted-foreground py-6 text-center text-sm">
              No leave requests found.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <Checkbox
                      aria-label="Select all pending leave requests"
                      checked={allSelected}
                      disabled={!hasSelectable}
                      onCheckedChange={(checked) => toggleAll(checked === true)}
                    />
                  </TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Dates</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dashboard.recent_leaves.map((leave) => {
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
                      <TableCell className="max-w-xs truncate">
                        {leave.description}
                      </TableCell>
                      <TableCell>
                        <Badge variant={getStatusBadgeVariant(leave.status)}>
                          {formatLeaveStatusLabel(leave.status, leave_statuses)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {isPending ? (
                          <div className="inline-flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setSelectedLeave(leave)}
                            >
                              View
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => setCancelLeave(leave)}
                            >
                              Cancel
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
          )}
        </div>
      </div>

      <BulkSelectionBar
        selectedCount={selectedCount}
        totalSelectable={totalSelectable}
        onClear={clearSelection}
        actions={
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => setBulkCancelOpen(true)}
          >
            Cancel Selected
          </Button>
        }
      />

      <BulkCancelLeavesDialog
        open={bulkCancelOpen}
        leaves={selectedLeaves}
        onClose={() => setBulkCancelOpen(false)}
        onCancelled={fetchDashboard}
      />

      <LeaveDetailsDialog
        leave={selectedLeave}
        onClose={() => setSelectedLeave(null)}
      />

      <CancelLeaveDialog
        leave={cancelLeave}
        onClose={() => setCancelLeave(null)}
        onCancelled={fetchDashboard}
      />
    </div>
  );
}
