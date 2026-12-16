"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Plus, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { DataPagination } from "@/components/DataPagination";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  applyLeaveApi,
  cancelLeaveApi,
  getApiErrorMessage,
  getEmployeeDashboardApi,
  getEmployeeLeavesApi,
} from "@/lib/api/client";
import { formatDisplayDate, formatLeaveStatusLabel } from "@/lib/leave-utils";
import {
  EmployeeDashboardType,
  EmployeeLeaveType,
  LeaveType,
  PaginationMeta,
} from "@/types/api";
import { LEAVE_STATUS, LEAVE_TYPE, ROLE } from "@/types/constrains";

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

async function loadEmployeeLeaves(
  page: number,
  pageSize: number,
  status: string,
) {
  const [leavesResponse, dashboardResponse] = await Promise.all([
    getEmployeeLeavesApi({ page, page_size: pageSize, status }),
    getEmployeeDashboardApi(),
  ]);
  return {
    leaves: leavesResponse.data?.leaves ?? [],
    pagination: leavesResponse.data?.pagination ?? null,
    dashboard: dashboardResponse.data,
  };
}

export default function EmployeePage() {
  const [leaves, setLeaves] = useState<EmployeeLeaveType[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [dashboard, setDashboard] = useState<EmployeeDashboardType | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [leaveType, setLeaveType] = useState<LeaveType>(
    LEAVE_TYPE.CASUAL_LEAVE as LeaveType,
  );
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [cancelTarget, setCancelTarget] = useState<EmployeeLeaveType | null>(
    null,
  );
  const [isCancelling, setIsCancelling] = useState(false);

  const todayStr = getTodayDateString();

  async function fetchLeaves() {
    setIsLoading(true);
    try {
      const data = await loadEmployeeLeaves(page, pageSize, statusFilter);
      setLeaves(data.leaves);
      setPagination(data.pagination);
      setDashboard(data.dashboard);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to load leaves"));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    (async () => {
      setIsLoading(true);
      try {
        const data = await loadEmployeeLeaves(page, pageSize, statusFilter);
        setLeaves(data.leaves);
        setPagination(data.pagination);
        setDashboard(data.dashboard);
      } catch (err) {
        toast.error(getApiErrorMessage(err, "Failed to load leaves"));
      } finally {
        setIsLoading(false);
      }
    })();
  }, [page, pageSize, statusFilter]);

  function resetForm() {
    setLeaveType(LEAVE_TYPE.CASUAL_LEAVE as LeaveType);
    setStartDate("");
    setEndDate("");
    setDescription("");
    setFormError("");
  }

  async function handleApplyLeave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError("");
    setIsSubmitting(true);

    try {
      const response = await applyLeaveApi({
        leave_type: leaveType,
        start_date: startDate,
        end_date: endDate,
        description: description.trim(),
      });

      if (response.success) {
        toast.success(response.message || "Leave applied successfully.");
        setIsDialogOpen(false);
        resetForm();
        await fetchLeaves();
      }
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Could not submit leave request."));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCancelLeave() {
    if (!cancelTarget) return;

    setIsCancelling(true);
    try {
      const response = await cancelLeaveApi(cancelTarget.id);
      if (response.success) {
        toast.success(response.message || "Leave cancelled successfully.");
        setCancelTarget(null);
        await fetchLeaves();
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Could not cancel leave request."));
    } finally {
      setIsCancelling(false);
    }
  }

  return (
    <ProtectedRoute allowedRoles={[ROLE.EMPLOYEE]}>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">My Leaves</h1>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => fetchLeaves()}
              disabled={isLoading}
            >
              <RefreshCw />
              Refresh
            </Button>

            <Dialog
              open={isDialogOpen}
              onOpenChange={(open) => {
                setIsDialogOpen(open);
                if (!open) resetForm();
              }}
            >
              <DialogTrigger asChild>
                <Button>
                  <Plus className="size-4" />
                  Apply for Leave
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle>Apply for Leave</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleApplyLeave} className="space-y-4">
                  {formError && (
                    <Alert variant="destructive">
                      <AlertCircle />
                      <AlertDescription>{formError}</AlertDescription>
                    </Alert>
                  )}

                  <FieldGroup className="gap-4">
                    <Field>
                      <FieldLabel htmlFor="leaveType">Leave type</FieldLabel>
                      <Select
                        value={leaveType}
                        onValueChange={(value) =>
                          setLeaveType(value as LeaveType)
                        }
                      >
                        <SelectTrigger id="leaveType" className="w-full">
                          <SelectValue placeholder="Select leave type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={LEAVE_TYPE.CASUAL_LEAVE}>
                            Casual Leave
                          </SelectItem>
                          <SelectItem value={LEAVE_TYPE.SICK_LEAVE}>
                            Sick Leave
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </Field>

                    <div className="grid grid-cols-2 gap-4">
                      <Field>
                        <FieldLabel htmlFor="startDate">Start date</FieldLabel>
                        <Input
                          id="startDate"
                          type="date"
                          min={todayStr}
                          required
                          value={startDate}
                          onChange={(e) => {
                            setStartDate(e.target.value);
                            if (endDate && e.target.value > endDate) {
                              setEndDate(e.target.value);
                            }
                          }}
                        />
                      </Field>

                      <Field>
                        <FieldLabel htmlFor="endDate">End date</FieldLabel>
                        <Input
                          id="endDate"
                          type="date"
                          min={startDate || todayStr}
                          required
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                        />
                      </Field>
                    </div>

                    <Field>
                      <FieldLabel htmlFor="description">Reason</FieldLabel>
                      <Textarea
                        id="description"
                        maxLength={500}
                        required
                        placeholder="Reason for leave..."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                      />
                    </Field>
                  </FieldGroup>

                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={isSubmitting}>
                      {isSubmitting ? "Submitting..." : "Submit Request"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="grid grid-cols-6 gap-4">
          <Card size="sm">
            <CardHeader>
              <CardTitle>Remaining Leave</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">
                {isLoading ? "—" : (dashboard?.remaining_leave ?? 0)}
              </p>
            </CardContent>
          </Card>

          <Card size="sm">
            <CardHeader>
              <CardTitle>Approved Leaves</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">
                {isLoading ? "—" : (dashboard?.approved_leaves ?? 0)}
              </p>
            </CardContent>
          </Card>

          <Card size="sm">
            <CardHeader>
              <CardTitle>Pending Leaves</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">
                {isLoading ? "—" : (dashboard?.pending_leaves ?? 0)}
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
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
              <TabsTrigger value={LEAVE_STATUS.CANCELLED}>
                Cancelled
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div>
            {isLoading ? (
              <div>loading....</div>
            ) : leaves.length === 0 ? (
              <div>No leave requests found.</div>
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
                        <TableCell className="font-bold">{leave.id}</TableCell>
                        <TableCell>
                          {leave.leave_type.split("_").join(" ").toLowerCase()}
                        </TableCell>
                        <TableCell>
                          <p>{formatDisplayDate(leave.start_date)}</p>
                          <p>{formatDisplayDate(leave.end_date)}</p>
                        </TableCell>
                        <TableCell>{leave.duration} day</TableCell>
                        <TableCell className="max-w-xs truncate">
                          {leave.description}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              leave.status === LEAVE_STATUS.APPROVED
                                ? "default"
                                : leave.status === LEAVE_STATUS.REJECTED
                                  ? "destructive"
                                  : leave.status === LEAVE_STATUS.PENDING
                                    ? "secondary"
                                    : "outline"
                            }
                          >
                            {formatLeaveStatusLabel(leave.status)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {formatDisplayDate(leave.created_at)}
                        </TableCell>
                        <TableCell className="text-right">
                          {leave.status === LEAVE_STATUS.PENDING ? (
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => setCancelTarget(leave)}
                              disabled={
                                isCancelling && cancelTarget?.id === leave.id
                              }
                            >
                              Cancel
                            </Button>
                          ) : (
                            <span>—</span>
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
        </div>

        <Dialog
          open={Boolean(cancelTarget)}
          onOpenChange={(open) => {
            if (!open && !isCancelling) {
              setCancelTarget(null);
            }
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Cancel Leave Request</DialogTitle>
            </DialogHeader>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCancelTarget(null)}
                disabled={isCancelling}
              >
                Keep
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={handleCancelLeave}
                disabled={isCancelling}
              >
                {isCancelling ? "Cancelling..." : "Confirm Cancel"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </ProtectedRoute>
  );
}
