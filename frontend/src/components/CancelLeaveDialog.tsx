"use client";

import { useState } from "react";
import { toast } from "sonner";
import type { LeaveDetailItem } from "@/components/LeaveDetailsDialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cancelLeaveApi, getApiErrorMessage } from "@/lib/api/client";
import { formatDateRangeLabel, formatLeaveTypeLabel } from "@/lib/leave-utils";
import { useAppSelector } from "@/store/hooks";

export function CancelLeaveDialog({
  leave,
  onClose,
  onCancelled,
}: {
  leave: LeaveDetailItem | null;
  onClose: () => void;
  onCancelled: () => Promise<void> | void;
}) {
  const leaveTypes = useAppSelector(
    (state) => state.constraints.data.leave_types,
  );
  const [isCancelling, setIsCancelling] = useState(false);

  async function handleConfirm() {
    if (!leave) return;
    setIsCancelling(true);
    try {
      const response = await cancelLeaveApi(leave.id);
      if (response.success) {
        toast.success(response.message || "Leave cancelled successfully.");
        onClose();
        await onCancelled();
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Could not cancel leave request."));
    } finally {
      setIsCancelling(false);
    }
  }

  return (
    <Dialog
      open={Boolean(leave)}
      onOpenChange={(open) => {
        if (!open && !isCancelling) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel Leave Request</DialogTitle>
          <DialogDescription>
            {leave
              ? `Are you sure you want to cancel your ${formatLeaveTypeLabel(leave.leave_type, leaveTypes).toLowerCase()} request (${formatDateRangeLabel(leave.start_date, leave.end_date)})?`
              : "Are you sure you want to cancel this leave request?"}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isCancelling}
          >
            Keep
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirm}
            disabled={isCancelling}
          >
            {isCancelling ? "Cancelling..." : "Confirm Cancel"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
