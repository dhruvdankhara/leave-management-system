"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  CheckIcon,
  MoreVerticalIcon,
  RefreshCwIcon,
  XIcon,
  EyeIcon,
} from "lucide-react";
import { toast } from "sonner";
import { DataPagination } from "@/components/DataPagination";
import { FilterBar } from "@/components/FilterBar";
import {
  LeaveDetailItem,
  LeaveDetailsDialog,
} from "@/components/LeaveDetailsDialog";
import { RejectLeaveDialog } from "@/components/RejectLeaveDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  approveLeaveApi,
  getApiErrorMessage,
  getManagerEmployeesApi,
  getManagerLeavesApi,
} from "@/lib/api/client";
import {
  formatDisplayDate,
  formatLeaveStatusLabel,
  formatLeaveTypeLabel,
  getStatusBadgeVariant,
} from "@/lib/leave-utils";
import { useAppSelector } from "@/store/hooks";
import {
  ConstraintOption,
  ManagerLeaveType,
  PaginationMeta,
} from "@/types/api";
import { LEAVE_STATUS } from "@/types/constrains";
import { Checkbox } from "@/components/ui/checkbox";
import { useLeaveSelection } from "@/hooks/use-leave-selection";
import { BulkApproveLeavesDialog } from "@/components/BulkApproveLeavesDialog";
import { BulkRejectLeavesDialog } from "@/components/BulkRejectLeavesDialog";
import { BulkSelectionBar } from "@/components/BulkSelectionBar";

export default function ManagerLeavesPage() {
  const {
    leave_types,
    leave_statuses,
    pagination: paginationConfig,
  } = useAppSelector((state) => state.constraints.data);

  const [leaves, setLeaves] = useState<ManagerLeaveType[]>([]);
  const [employeeOptions, setEmployeeOptions] = useState<ConstraintOption[]>(
    [],
  );
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [approvingId, setApprovingId] = useState<number | null>(null);
  const [selectedLeave, setSelectedLeave] = useState<LeaveDetailItem | null>(
    null,
  );
  const [rejectLeaveId, setRejectLeaveId] = useState<number | null>(null);

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [leaveTypeFilter, setLeaveTypeFilter] = useState("ALL");
  const [employeeFilter, setEmployeeFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [month, setMonth] = useState("ALL");
  const [year, setYear] = useState("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(paginationConfig.default_page_size);
  const [bulkApproveOpen, setBulkApproveOpen] = useState(false);
  const [bulkRejectOpen, setBulkRejectOpen] = useState(false);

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
  } = useLeaveSelection(leaves);

  useEffect(() => {
    (async () => {
      try {
        const response = await getManagerEmployeesApi({ all: true });
        const list = response.data?.employees ?? [];
        setEmployeeOptions(
          list.map((emp) => ({
            value: String(emp.id),
            label: emp.name,
          })),
        );
      } catch {
        setEmployeeOptions([]);
      }
    })();
  }, []);

  const fetchLeaves = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await getManagerLeavesApi({
        page,
        page_size: pageSize,
        status: statusFilter,
        leave_type: leaveTypeFilter,
        employee_id: employeeFilter,
        search,
        month,
        year,
        start_date: startDate,
        end_date: endDate,
      });
      setLeaves(response.data?.leaves ?? []);
      setPagination(response.data?.pagination ?? null);
      clearSelection();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to fetch leave requests"));
    } finally {
      setIsLoading(false);
    }
  }, [
    page,
    pageSize,
    statusFilter,
    leaveTypeFilter,
    employeeFilter,
    search,
    month,
    year,
    startDate,
    endDate,
    clearSelection,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchLeaves();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchLeaves]);

  async function handleApprove(leaveId: number) {
    setApprovingId(leaveId);
    try {
      const response = await approveLeaveApi(leaveId);
      if (response.success) {
        toast.success("Leave approved successfully");
        await fetchLeaves();
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Could not approve leave"));
    } finally {
      setApprovingId(null);
    }
  }

  const hasActiveFilters =
    statusFilter !== "ALL" ||
    leaveTypeFilter !== "ALL" ||
    employeeFilter !== "ALL" ||
    Boolean(search) ||
    month !== "ALL" ||
    year !== "ALL" ||
    Boolean(startDate) ||
    Boolean(endDate);

  function handleReset() {
    setStatusFilter("ALL");
    setLeaveTypeFilter("ALL");
    setEmployeeFilter("ALL");
    setSearch("");
    setMonth("ALL");
    setYear("ALL");
    setStartDate("");
    setEndDate("");
    setPage(1);
    clearSelection();
  }

  return (
    <div className={`space-y-6 ${hasSelection ? "pb-16" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Leave Requests</h1>
        <Button variant="outline" onClick={fetchLeaves} disabled={isLoading}>
          <RefreshCwIcon className={`${isLoading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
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
        searchPlaceholder="Search employee or reason..."
        selects={[
          {
            key: "employee",
            label: "Employee",
            value: employeeFilter,
            options: employeeOptions,
            onChange: (value) => {
              setEmployeeFilter(value);
              setPage(1);
            },
            allLabel: "All Employees",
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
                  <TableHead>Status</TableHead>
                  <TableHead>Applied</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {leaves.map((leave) => {
                  const isPending = leave.status === LEAVE_STATUS.PENDING;
                  const isApprovingThis = approvingId === leave.id;

                  return (
                    <TableRow key={leave.id}>
                      <TableCell>
                        <Checkbox
                          aria-label={`Select leave request for ${leave.user.name}`}
                          checked={isPending && isSelected(leave.id)}
                          disabled={!isPending}
                          onCheckedChange={(checked) =>
                            toggleRow(leave.id, checked === true)
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <Link
                          href={`/manager/employees/${leave.user.id}`}
                          className="font-bold hover:underline"
                        >
                          {leave.user.name}
                        </Link>
                        <p className="text-muted-foreground text-xs">
                          {leave.user.email}
                        </p>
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
                          {formatLeaveStatusLabel(leave.status, leave_statuses)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {formatDisplayDate(leave.created_at)}
                      </TableCell>
                      <TableCell className="text-right">
                        {leave.status === LEAVE_STATUS.PENDING ? (
                          <div className="inline-flex items-center justify-end gap-2">
                            <Popover>
                              <PopoverTrigger asChild>
                                <Button variant="outline" size="icon-sm">
                                  <MoreVerticalIcon />
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent className="w-40">
                                <PopoverHeader>
                                  <PopoverTitle>Action</PopoverTitle>
                                  <Button
                                    variant="ghost"
                                    onClick={() => setSelectedLeave(leave)}
                                  >
                                    <EyeIcon className="size-3" />
                                    View Details
                                  </Button>
                                  <Button
                                    onClick={() => handleApprove(leave.id)}
                                    disabled={isApprovingThis}
                                  >
                                    <CheckIcon className="size-3" />
                                    {isApprovingThis
                                      ? "Approving..."
                                      : "Approve"}
                                  </Button>
                                  <Button
                                    variant="destructive"
                                    onClick={() => setRejectLeaveId(leave.id)}
                                    disabled={isApprovingThis}
                                  >
                                    <XIcon className="size-3" />
                                    Reject
                                  </Button>
                                </PopoverHeader>
                              </PopoverContent>
                            </Popover>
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
        onApproved={fetchLeaves}
      />

      <BulkRejectLeavesDialog
        open={bulkRejectOpen}
        leaves={selectedLeaves}
        onClose={() => setBulkRejectOpen(false)}
        onRejected={fetchLeaves}
      />

      <LeaveDetailsDialog
        leave={selectedLeave}
        onClose={() => setSelectedLeave(null)}
      />

      <RejectLeaveDialog
        leaveId={rejectLeaveId}
        onClose={() => setRejectLeaveId(null)}
        onRejected={fetchLeaves}
      />
    </div>
  );
}
