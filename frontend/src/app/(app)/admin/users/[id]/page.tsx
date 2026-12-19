"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeftIcon, RefreshCwIcon } from "lucide-react";
import { toast } from "sonner";
import { DataPagination } from "@/components/DataPagination";
import { FilterBar } from "@/components/FilterBar";
import {
  LeaveDetailItem,
  LeaveDetailsDialog,
} from "@/components/LeaveDetailsDialog";
import { StatCard } from "@/components/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  assignRoleApi,
  getAdminUserDetailApi,
  getApiErrorMessage,
  toggleUserStatusApi,
} from "@/lib/api/client";
import {
  formatDisplayDate,
  formatLeaveStatusLabel,
  formatLeaveTypeLabel,
  formatRoleLabel,
  getStatusBadgeVariant,
} from "@/lib/leave-utils";
import { useAppSelector } from "@/store/hooks";
import { AdminUserDetailApiType, AssignableRoleType } from "@/types/api";
import { ROLE } from "@/types/constrains";

export default function AdminUserDetailPage() {
  const params = useParams<{ id: string }>();
  const userId = Number(params.id);
  const { user: currentUser } = useAppSelector((state) => state.auth);
  const {
    roles,
    assignable_roles,
    leave_types,
    leave_statuses,
    pagination: paginationConfig,
  } = useAppSelector((state) => state.constraints.data);

  const [detail, setDetail] = useState<AdminUserDetailApiType | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [selectedLeave, setSelectedLeave] = useState<LeaveDetailItem | null>(
    null,
  );

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [leaveTypeFilter, setLeaveTypeFilter] = useState("ALL");
  const [month, setMonth] = useState("ALL");
  const [year, setYear] = useState("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(paginationConfig.default_page_size);

  const fetchDetail = useCallback(async () => {
    if (!Number.isFinite(userId)) return;
    setIsLoading(true);
    try {
      const response = await getAdminUserDetailApi(userId, {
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
      setDetail(response.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to load user details."));
    } finally {
      setIsLoading(false);
    }
  }, [
    userId,
    page,
    pageSize,
    search,
    statusFilter,
    leaveTypeFilter,
    month,
    year,
    startDate,
    endDate,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchDetail();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchDetail]);

  async function handleRoleChange(newRole: AssignableRoleType) {
    if (!detail) return;
    setIsUpdating(true);
    try {
      const response = await assignRoleApi(detail.user.id, newRole);
      if (response.success) {
        toast.success(response.message || "Role updated successfully.");
        await fetchDetail();
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to update role."));
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleToggleStatus() {
    if (!detail) return;
    setIsUpdating(true);
    try {
      const response = await toggleUserStatusApi(detail.user.id);
      if (response.success) {
        toast.success(response.message || "User status updated.");
        await fetchDetail();
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to update status."));
    } finally {
      setIsUpdating(false);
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

  const targetUser = detail?.user;
  const isSelf = currentUser?.id === targetUser?.id;
  const isSuperAdmin = targetUser?.role === ROLE.ADMIN;
  const canManage = Boolean(targetUser) && !isSelf && !isSuperAdmin;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col items-start gap-3">
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin/users">
              <ArrowLeftIcon />
              Back to Users
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold">
              {targetUser ? targetUser.name : isLoading ? "Loading..." : "User"}
            </h1>
            {targetUser && (
              <p className="text-muted-foreground text-sm">
                {targetUser.email}
              </p>
            )}
          </div>
        </div>
        <Button variant="outline" onClick={fetchDetail} disabled={isLoading}>
          <RefreshCwIcon className={`${isLoading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {targetUser && (
        <Card size="sm">
          <CardHeader>
            <CardTitle>Profile Data</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-4">
            <div className="grid grid-cols-2 gap-6 text-sm sm:grid-cols-4">
              <div>
                <p className="text-muted-foreground text-xs">Role</p>
                <Badge variant="outline" className="mt-1">
                  {formatRoleLabel(targetUser.role, roles)}
                </Badge>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Status</p>
                <Badge
                  variant={targetUser.is_active ? "default" : "destructive"}
                  className="mt-1"
                >
                  {targetUser.is_active ? "Active" : "Inactive"}
                </Badge>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Joined Date</p>
                <p className="mt-1 font-medium">
                  {formatDisplayDate(targetUser.created_at)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Last Updated</p>
                <p className="mt-1 font-medium">
                  {formatDisplayDate(targetUser.updated_at)}
                </p>
              </div>
            </div>

            {canManage && (
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  value={targetUser.role}
                  disabled={isUpdating}
                  onValueChange={(value) =>
                    handleRoleChange(value as AssignableRoleType)
                  }
                >
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {assignable_roles.map((r) => (
                      <SelectItem key={r.value} value={r.value}>
                        {r.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  variant={targetUser.is_active ? "destructive" : "default"}
                  disabled={isUpdating}
                  onClick={handleToggleStatus}
                >
                  {targetUser.is_active ? "Deactivate User" : "Activate User"}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {detail && (
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <StatCard
            title="Remaining Leave"
            value={`${detail.stats.remaining_leave} / ${detail.stats.annual_leave_limit}`}
          />
          <StatCard title="Used Days" value={detail.stats.used_leaves} />
          <StatCard title="Approved" value={detail.stats.approved_leaves} />
          <StatCard title="Pending" value={detail.stats.pending_leaves} />
          <StatCard title="Rejected" value={detail.stats.rejected_leaves} />
        </div>
      )}

      <div className="space-y-4">
        <h3 className="text-xl font-bold">Leave History</h3>
        <CardContent className="space-y-4">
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
          ) : !detail?.leaves.length ? (
            <div className="py-8 text-center text-sm">
              No leave records found.
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>Dates</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Applied</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detail.leaves.map((leave) => (
                    <TableRow key={leave.id}>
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
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedLeave(leave)}
                        >
                          View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <DataPagination
                pagination={detail.pagination}
                onPageChange={setPage}
                onPageSizeChange={(nextPageSize) => {
                  setPageSize(nextPageSize);
                  setPage(1);
                }}
                isLoading={isLoading}
              />
            </>
          )}
        </CardContent>
      </div>

      <LeaveDetailsDialog
        leave={selectedLeave}
        onClose={() => setSelectedLeave(null)}
      />
    </div>
  );
}
