"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  formatDisplayDate,
  formatLeaveStatusLabel,
  formatLeaveTypeLabel,
  getStatusBadgeVariant,
} from "@/lib/leave-utils";
import { useAppSelector } from "@/store/hooks";

export interface LeaveDetailItem {
  id: number;
  description: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  duration: number;
  status: string;
  rejection_reason?: string | null;
  reviewed_by?: {
    id: number;
    name: string;
  } | null;
  reviewed_at?: string | null;
  created_at: string;
  updated_at?: string;
  user?: {
    id: number;
    name: string;
    email: string;
  };
}

export function LeaveDetailsDialog({
  leave,
  onClose,
}: {
  leave: LeaveDetailItem | null;
  onClose: () => void;
}) {
  const { leave_types, leave_statuses } = useAppSelector(
    (state) => state.constraints.data,
  );

  return (
    <Dialog
      open={Boolean(leave)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Leave Details <Badge variant={"outline"}>ID: {leave?.id}</Badge>
          </DialogTitle>
        </DialogHeader>

        {leave && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3">
              {leave.user && (
                <div>
                  <p className="text-muted-foreground text-xs">Employee</p>
                  <p className="font-medium">{leave.user.name}</p>
                  <p className="text-muted-foreground text-xs">
                    {leave.user.email}
                  </p>
                </div>
              )}
              <div>
                <p className="text-muted-foreground text-xs">Status</p>
                <Badge variant={getStatusBadgeVariant(leave.status)}>
                  {formatLeaveStatusLabel(leave.status, leave_statuses)}
                </Badge>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Leave Type</p>
                <p>{formatLeaveTypeLabel(leave.leave_type, leave_types)}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Duration</p>
                <p>{leave.duration} days</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Start Date</p>
                <p>{formatDisplayDate(leave.start_date)}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">End Date</p>
                <p>{formatDisplayDate(leave.end_date)}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Reviewed By</p>
                <p>{leave.reviewed_by?.name || "—"}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Reviewed At</p>
                <p>{formatDisplayDate(leave.reviewed_at)}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Applied On</p>
                <p>{formatDisplayDate(leave.created_at)}</p>
              </div>
              {leave.updated_at && (
                <div>
                  <p className="text-muted-foreground text-xs">Updated At</p>
                  <p>{formatDisplayDate(leave.updated_at)}</p>
                </div>
              )}
            </div>

            <div>
              <p className="text-muted-foreground text-xs">Reason</p>
              <p className="whitespace-pre-wrap">{leave.description}</p>
            </div>

            {leave.rejection_reason && (
              <div>
                <p className="text-muted-foreground text-xs">
                  Rejection Reason
                </p>
                <p className="text-destructive whitespace-pre-wrap">
                  {leave.rejection_reason}
                </p>
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
