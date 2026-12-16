"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, MoreVertical, RefreshCw, X } from "lucide-react";
import { toast } from "sonner";

import { DataPagination } from "@/components/DataPagination";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError } from "@/components/ui/field";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  approveLeaveApi,
  getApiErrorMessage,
  getManagerDashboardApi,
  getManagerLeavesApi,
  rejectLeaveApi,
} from "@/lib/api/client";
import {
  formatDisplayDate,
  formatLeaveStatusLabel,
  getStatusBadgeVariant,
} from "@/lib/leave-utils";
import {
  ManagerDashboardType,
  ManagerLeaveType,
  PaginationMeta,
} from "@/types/api";
import { LEAVE_STATUS, ROLE } from "@/types/constrains";
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";

async function loadManagerLeaves(
  page: number,
  pageSize: number,
  status: string,
) {
  const [leavesResponse, dashboardResponse] = await Promise.all([
    getManagerLeavesApi({ page, page_size: pageSize, status }),
    getManagerDashboardApi(),
  ]);
  return {
    leaves: leavesResponse.data?.leaves ?? [],
    pagination: leavesResponse.data?.pagination ?? null,
    dashboard: dashboardResponse.data,
  };
}

export default function ManagerPage() {
  const [leaves, setLeaves] = useState<ManagerLeaveType[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [dashboard, setDashboard] = useState<ManagerDashboardType | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [approvingId, setApprovingId] = useState<number | null>(null);
  const [selectedLeave, setSelectedLeave] = useState<ManagerLeaveType | null>(
    null,
  );

  const [rejectTarget, setRejectTarget] = useState<ManagerLeaveType | null>(
    null,
  );
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejectError, setRejectError] = useState("");
  const [isRejecting, setIsRejecting] = useState(false);

  async function fetchLeaves() {
    setIsLoading(true);
    try {
      const data = await loadManagerLeaves(page, pageSize, statusFilter);
      setLeaves(data.leaves);
      setPagination(data.pagination);
      setDashboard(data.dashboard);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to fetch leave requests"));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    (async () => {
      setIsLoading(true);
      try {
        const data = await loadManagerLeaves(page, pageSize, statusFilter);
        setLeaves(data.leaves);
        setPagination(data.pagination);
        setDashboard(data.dashboard);
      } catch (err) {
        toast.error(getApiErrorMessage(err, "Failed to fetch leave requests"));
      } finally {
        setIsLoading(false);
      }
    })();
  }, [page, pageSize, statusFilter]);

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

  function openRejectDialog(leave: ManagerLeaveType) {
    setRejectTarget(leave);
    setRejectionReason("");
    setRejectError("");
  }

  async function handleRejectSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!rejectTarget) return;

    const trimmed = rejectionReason.trim();
    if (!trimmed) {
      toast.error("Rejection reason is required");
      return;
    }

    setIsRejecting(true);
    setRejectError("");
    try {
      const response = await rejectLeaveApi(rejectTarget.id, trimmed);
      if (response.success) {
        toast.success("Leave rejected successfully");
        setRejectTarget(null);
        setRejectionReason("");
        await fetchLeaves();
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Could not reject leave"));
    } finally {
      setIsRejecting(false);
    }
  }

  return (
    <ProtectedRoute allowedRoles={[ROLE.MANAGER]}>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Leaves</h1>
          <div className="flex items-center gap-2">
            <Button variant="outline" asChild>
              <Link href="/manager/employees">
                View Employee Leave Statistics
              </Link>
            </Button>
            <Button
              variant="outline"
              onClick={() => fetchLeaves()}
              disabled={isLoading}
            >
              <RefreshCw />
              Refresh
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-5 gap-4">
          <Card size="sm">
            <CardHeader>
              <CardTitle>Pending Requests</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">
                {isLoading ? "—" : (dashboard?.pending_requests ?? 0)}
              </p>
            </CardContent>
          </Card>

          <Card size="sm">
            <CardHeader>
              <CardTitle>Approved Today</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">
                {isLoading ? "—" : (dashboard?.approved_today ?? 0)}
              </p>
            </CardContent>
          </Card>

          <Card size="sm">
            <CardHeader>
              <CardTitle>Total Employees</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">
                {isLoading ? "—" : (dashboard?.total_employees ?? 0)}
              </p>
            </CardContent>
          </Card>
        </div>

        <div>
          <Tabs
            value={statusFilter}
            onValueChange={(value) => {
              setStatusFilter(value);
              setPage(1);
            }}
          >
            <TabsList>
              <TabsTrigger value="ALL">All</TabsTrigger>
              <TabsTrigger value={LEAVE_STATUS.PENDING}>Pending</TabsTrigger>
              <TabsTrigger value={LEAVE_STATUS.APPROVED}>Approved</TabsTrigger>
              <TabsTrigger value={LEAVE_STATUS.REJECTED}>Rejected</TabsTrigger>
            </TabsList>
          </Tabs>

          <div>
            {isLoading ? (
              <div>Loading...</div>
            ) : leaves.length === 0 ? (
              <div>No leave requests found.</div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Employee Name</TableHead>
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
                      const isApprovingThis = approvingId === leave.id;

                      return (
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
                            <p className="font-bold">{leave.user.name}</p>
                            <p className="text-xs">{leave.user.email}</p>
                          </TableCell>
                          <TableCell>
                            {leave.leave_type.split("_").join(" ").toLowerCase()}
                          </TableCell>
                          <TableCell>
                            <p>{formatDisplayDate(leave.start_date)}</p>
                            <p>{formatDisplayDate(leave.end_date)}</p>
                          </TableCell>
                          <TableCell>
                            {leave.duration}{" "}
                            {leave.duration === 1 ? "day" : "days"}
                          </TableCell>
                          <TableCell className="max-w-xs">
                            <p className="truncate">{leave.description}</p>
                          </TableCell>
                          <TableCell>
                            <Badge variant={getStatusBadgeVariant(leave.status)}>
                              {formatLeaveStatusLabel(leave.status)}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {formatDisplayDate(leave.created_at)}
                          </TableCell>
                          <TableCell className="text-right">
                            {leave.status === LEAVE_STATUS.PENDING ? (
                              <div className="inline-flex items-center justify-end gap-2">
                                <Popover>
                                  <PopoverTrigger>
                                    <Button variant="outline" size="icon-lg">
                                      <MoreVertical />
                                    </Button>
                                  </PopoverTrigger>
                                  <PopoverContent className="w-40">
                                    <PopoverHeader>
                                      <PopoverTitle>Action</PopoverTitle>
                                      <Button
                                        onClick={() => handleApprove(leave.id)}
                                        disabled={isApprovingThis}
                                      >
                                        <Check className="size-3" />
                                        {isApprovingThis
                                          ? "Approving..."
                                          : "Approve"}
                                      </Button>
                                      <Button
                                        variant="destructive"
                                        onClick={() => openRejectDialog(leave)}
                                        disabled={isApprovingThis}
                                      >
                                        <X className="size-3" />
                                        Reject
                                      </Button>
                                    </PopoverHeader>
                                  </PopoverContent>
                                </Popover>
                              </div>
                            ) : (
                              <span>reviewed</span>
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
        </div>

        <Dialog
          open={Boolean(selectedLeave)}
          onOpenChange={(open) => {
            if (!open) setSelectedLeave(null);
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Leave Details, id: {selectedLeave?.id}</DialogTitle>
            </DialogHeader>

            {selectedLeave && (
              <div className="space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs">Name</p>
                    <p className="font-medium">{selectedLeave.user.name}</p>
                    <p className="text-xs">{selectedLeave.user.email}</p>
                  </div>
                  <div>
                    <p className="text-xs">Status</p>
                    <Badge
                      variant={getStatusBadgeVariant(selectedLeave.status)}
                    >
                      {formatLeaveStatusLabel(selectedLeave.status)}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-xs">Leave Type</p>
                    <p>
                      {selectedLeave.leave_type
                        .split("_")
                        .join(" ")
                        .toLowerCase()}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs">Duration</p>
                    <p>{selectedLeave.duration} day</p>
                  </div>
                  <div>
                    <p className="text-xs">Start Date</p>
                    <p>{formatDisplayDate(selectedLeave.start_date)}</p>
                  </div>
                  <div>
                    <p className="text-xs">End Date</p>
                    <p>{formatDisplayDate(selectedLeave.end_date)}</p>
                  </div>
                  <div>
                    <p className="text-xs">Reviewed By</p>
                    <p>{selectedLeave.reviewed_by?.name || "—"}</p>
                  </div>
                  <div>
                    <p className="text-xs">Reviewed At</p>
                    <p>{formatDisplayDate(selectedLeave.reviewed_at)}</p>
                  </div>
                  <div>
                    <p className="text-xs">Applied On</p>
                    <p>{formatDisplayDate(selectedLeave.created_at)}</p>
                  </div>
                  <div>
                    <p className="text-xs">Updated At</p>
                    <p>{formatDisplayDate(selectedLeave.updated_at)}</p>
                  </div>
                </div>

                <div>
                  <p className="text-xs">Reason</p>
                  <p className="whitespace-pre-wrap">
                    {selectedLeave.description}
                  </p>
                </div>

                {selectedLeave.rejection_reason && (
                  <div>
                    <p className="text-xs">Rejection Reason</p>
                    <p className="whitespace-pre-wrap">
                      {selectedLeave.rejection_reason}
                    </p>
                  </div>
                )}
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setSelectedLeave(null)}
              >
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog
          open={Boolean(rejectTarget)}
          onOpenChange={(open) => {
            if (!open) {
              setRejectTarget(null);
              setRejectionReason("");
              setRejectError("");
            }
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reject Leave Request Reason</DialogTitle>
            </DialogHeader>

            <form onSubmit={handleRejectSubmit} className="space-y-4">
              <Field>
                <Textarea
                  id="rejectionReason"
                  required
                  placeholder="Reason to reject the leave request"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                />
                {rejectError && <FieldError>{rejectError}</FieldError>}
              </Field>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setRejectTarget(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="destructive"
                  disabled={isRejecting}
                >
                  {isRejecting ? "Rejecting..." : "Confirm Rejection"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </ProtectedRoute>
  );
}
