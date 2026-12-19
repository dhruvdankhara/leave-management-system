"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRightIcon, CheckIcon, RefreshCwIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { FilterBar } from "@/components/FilterBar";
import {
  LeaveDetailItem,
  LeaveDetailsDialog,
} from "@/components/LeaveDetailsDialog";
import { RejectLeaveDialog } from "@/components/RejectLeaveDialog";
import { StatCard } from "@/components/StatCard";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  approveLeaveApi,
  getApiErrorMessage,
  getManagerDashboardApi,
} from "@/lib/api/client";
import { formatDisplayDate, formatLeaveTypeLabel } from "@/lib/leave-utils";
import { useAppSelector } from "@/store/hooks";
import { ManagerDashboardType } from "@/types/api";
import { Checkbox } from "@/components/ui/checkbox";
import { useLeaveSelection } from "@/hooks/use-leave-selection";
import { BulkApproveLeavesDialog } from "@/components/BulkApproveLeavesDialog";
import { BulkRejectLeavesDialog } from "@/components/BulkRejectLeavesDialog";
import { BulkSelectionBar } from "@/components/BulkSelectionBar";

export default function ManagerDashboardPage() {
  const leaveTypes = useAppSelector(
    (state) => state.constraints.data.leave_types,
  );
  const [dashboard, setDashboard] = useState<ManagerDashboardType | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [approvingId, setApprovingId] = useState<number | null>(null);
  const [selectedLeave, setSelectedLeave] = useState<LeaveDetailItem | null>(
    null,
  );
  const [rejectLeaveId, setRejectLeaveId] = useState<number | null>(null);

  const [month, setMonth] = useState("ALL");
  const [year, setYear] = useState("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [bulkApproveOpen, setBulkApproveOpen] = useState(false);
  const [bulkRejectOpen, setBulkRejectOpen] = useState(false);

  const pendingLeaves = useMemo(
    () => dashboard?.recent_pending_leaves ?? [],
    [dashboard?.recent_pending_leaves],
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
  } = useLeaveSelection(pendingLeaves);

  const fetchDashboard = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await getManagerDashboardApi({
        month,
        year,
        start_date: startDate,
        end_date: endDate,
      });
      setDashboard(response.data);
      clearSelection();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to load manager dashboard."));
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

  async function handleApprove(leaveId: number) {
    setApprovingId(leaveId);
    try {
      const response = await approveLeaveApi(leaveId);
      if (response.success) {
        toast.success("Leave approved successfully");
        await fetchDashboard();
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Could not approve leave"));
    } finally {
      setApprovingId(null);
    }
  }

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
        <h1 className="text-2xl font-bold">Manager Dashboard</h1>
        <Button variant="outline" onClick={fetchDashboard} disabled={isLoading}>
          <RefreshCwIcon className={`${isLoading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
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
          title="Pending Requests"
          value={dashboard?.pending_requests ?? 0}
          isLoading={isLoading}
        />
        <StatCard
          title="Approved Today"
          value={dashboard?.approved_today ?? 0}
          isLoading={isLoading}
        />
        <StatCard
          title="Approved Leaves"
          value={dashboard?.approved_leaves ?? 0}
          isLoading={isLoading}
        />
        <StatCard
          title="Rejected Leaves"
          value={dashboard?.rejected_leaves ?? 0}
          isLoading={isLoading}
        />
        <StatCard
          title="Total Employees"
          value={dashboard?.total_employees ?? 0}
          subtitle={`${dashboard?.active_employees ?? 0} active`}
          isLoading={isLoading}
        />
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Recent Pending Requests</h3>
          <Button variant="ghost" className="hover:underline" size="sm" asChild>
            <Link href="/manager/leaves">
              View all leaves
              <ArrowRightIcon />
            </Link>
          </Button>
        </div>
        <div>
          {isLoading ? (
            <div className="py-6 text-center text-sm">Loading...</div>
          ) : !dashboard?.recent_pending_leaves.length ? (
            <div className="py-6 text-center text-sm">
              No pending leave requests.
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
                  <TableHead>Employee</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Dates</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dashboard.recent_pending_leaves.map((leave) => (
                  <TableRow key={leave.id}>
                    <TableCell>
                      <Checkbox
                        aria-label={`Select leave request for ${leave.user.name}`}
                        checked={isSelected(leave.id)}
                        onCheckedChange={(checked) =>
                          toggleRow(leave.id, checked === true)
                        }
                      />
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/manager/employees/${leave.user.id}`}
                        className="font-semibold hover:underline"
                      >
                        {leave.user.name}
                      </Link>
                      <p className="text-muted-foreground text-xs">
                        {leave.user.email}
                      </p>
                    </TableCell>
                    <TableCell>
                      {formatLeaveTypeLabel(leave.leave_type, leaveTypes)}
                    </TableCell>
                    <TableCell>
                      <p>{formatDisplayDate(leave.start_date)}</p>
                      <p>{formatDisplayDate(leave.end_date)}</p>
                    </TableCell>
                    <TableCell>{leave.duration} days</TableCell>
                    <TableCell className="max-w-xs">
                      <p className="truncate">{leave.description}</p>
                    </TableCell>
                    <TableCell className="text-right">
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
                    </TableCell>
                  </TableRow>
                ))}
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
        leaves={selectedLeaves}
        onClose={() => setBulkApproveOpen(false)}
        onApproved={fetchDashboard}
      />

      <BulkRejectLeavesDialog
        open={bulkRejectOpen}
        leaves={selectedLeaves}
        onClose={() => setBulkRejectOpen(false)}
        onRejected={fetchDashboard}
      />

      <LeaveDetailsDialog
        leave={selectedLeave}
        onClose={() => setSelectedLeave(null)}
      />

      <RejectLeaveDialog
        leaveId={rejectLeaveId}
        onClose={() => setRejectLeaveId(null)}
        onRejected={fetchDashboard}
      />
    </div>
  );
}
