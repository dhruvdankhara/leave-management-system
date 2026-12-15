"use client";

import { useEffect, useState } from "react";
import { Check, MoreVertical, RefreshCw, X } from "lucide-react";
import { toast } from "sonner";

import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  getManagerLeavesApi,
  rejectLeaveApi,
} from "@/lib/api/client";
import { formatDisplayDate, formatLeaveStatusLabel } from "@/lib/leave-utils";
import { ManagerLeaveType } from "@/types/api";
import { LEAVE_STATUS, ROLE } from "@/types/constrains";
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";

export default function ManagerPage() {
  const [leaves, setLeaves] = useState<ManagerLeaveType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [approvingId, setApprovingId] = useState<number | null>(null);

  const [rejectTarget, setRejectTarget] = useState<ManagerLeaveType | null>(
    null,
  );
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejectError, setRejectError] = useState("");
  const [isRejecting, setIsRejecting] = useState(false);

  async function fetchLeaves() {
    setIsLoading(true);
    try {
      const response = await getManagerLeavesApi();
      setLeaves(response.data?.leaves);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to fetch leave requests"));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    (async () => {
      await fetchLeaves();
    })();
  }, []);

  const filteredLeaves = leaves.filter(
    (leave) => statusFilter === "ALL" || leave.status === statusFilter,
  );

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
        <div className="flex gap-3 items-center justify-between">
          <h1 className="text-2xl font-bold">Leaves</h1>
          <Button
            variant="outline"
            onClick={() => fetchLeaves()}
            disabled={isLoading}
          >
            <RefreshCw />
            Refresh
          </Button>
        </div>

        <div>
          <Tabs value={statusFilter} onValueChange={setStatusFilter}>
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
            ) : filteredLeaves.length === 0 ? (
              <div>No leave requests found.</div>
            ) : (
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
                  {filteredLeaves.map((leave) => {
                    const isApprovingThis = approvingId === leave.id;

                    return (
                      <TableRow key={leave.id}>
                        <TableCell className="font-bold">{leave.id}</TableCell>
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
            )}
          </div>
        </div>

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
