"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { getApiErrorMessage, rejectLeaveApi } from "@/lib/api/client";
import { useAppSelector } from "@/store/hooks";

export function RejectLeaveDialog({
  leaveId,
  onClose,
  onRejected,
}: {
  leaveId: number | null;
  onClose: () => void;
  onRejected: () => Promise<void> | void;
}) {
  const maxLength = useAppSelector(
    (state) => state.constraints.data.max_rejection_reason_length,
  );
  const [rejectionReason, setRejectionReason] = useState("");
  const [error, setError] = useState("");
  const [isRejecting, setIsRejecting] = useState(false);

  function handleClose() {
    if (isRejecting) return;
    setRejectionReason("");
    setError("");
    onClose();
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!leaveId) return;

    const trimmed = rejectionReason.trim();
    if (!trimmed) {
      setError("Rejection reason is required.");
      return;
    }

    setIsRejecting(true);
    setError("");
    try {
      const response = await rejectLeaveApi(leaveId, trimmed);
      if (response.success) {
        toast.success("Leave rejected successfully");
        setRejectionReason("");
        onClose();
        await onRejected();
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not reject leave"));
    } finally {
      setIsRejecting(false);
    }
  }

  return (
    <Dialog
      open={Boolean(leaveId)}
      onOpenChange={(open) => {
        if (!open) handleClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reject Leave Request</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Field>
            <Textarea
              id="rejectionReason"
              required
              maxLength={maxLength}
              placeholder="Reason to reject the leave request"
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
            />
            <div className="text-muted-foreground flex justify-end text-xs">
              {rejectionReason.length} / {maxLength}
            </div>
            {error && <FieldError>{error}</FieldError>}
          </Field>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isRejecting}
            >
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={isRejecting}>
              {isRejecting ? "Rejecting..." : "Confirm Rejection"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
