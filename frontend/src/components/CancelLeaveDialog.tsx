"use client";

import { useState } from "react";
import { toast } from "sonner";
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

export function CancelLeaveDialog({
  leaveId,
  onClose,
  onCancelled,
}: {
  leaveId: number | null;
  onClose: () => void;
  onCancelled: () => Promise<void> | void;
}) {
  const [isCancelling, setIsCancelling] = useState(false);

  async function handleConfirm() {
    if (!leaveId) return;
    setIsCancelling(true);
    try {
      const response = await cancelLeaveApi(leaveId);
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
      open={Boolean(leaveId)}
      onOpenChange={(open) => {
        if (!open && !isCancelling) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel Leave Request</DialogTitle>
          <DialogDescription>
            Are you sure you want to cancel leave request (id: {leaveId})?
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
