"use client";

import { useState } from "react";
import { AlertCircleIcon } from "lucide-react";
import { toast } from "sonner";
import type { LeaveDetailItem } from "@/components/LeaveDetailsDialog";
import { SelectedLeavesList } from "@/components/SelectedLeavesList";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  bulkCancelLeavesApi,
  getApiErrorMessage,
  getApiSkippedMessages,
} from "@/lib/api/client";
import { formatBulkSkippedDescription } from "@/lib/leave-utils";

export function BulkCancelLeavesDialog({
  open,
  leaves,
  onClose,
  onCancelled,
}: {
  open: boolean;
  leaves: LeaveDetailItem[];
  onClose: () => void;
  onCancelled: () => Promise<void> | void;
}) {
  const [isCancelling, setIsCancelling] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [skippedDetails, setSkippedDetails] = useState<string[]>([]);

  function handleClose() {
    if (isCancelling) return;
    setErrorMessage("");
    setSkippedDetails([]);
    onClose();
  }

  async function handleConfirm() {
    if (!leaves.length) return;

    setIsCancelling(true);
    setErrorMessage("");
    setSkippedDetails([]);

    try {
      const response = await bulkCancelLeavesApi(
        leaves.map((leave) => leave.id),
      );
      if (response.success) {
        const skipped = response.data?.skipped ?? [];
        if (skipped.length > 0) {
          toast.warning(response.message || "Some leaves were skipped.", {
            description: formatBulkSkippedDescription(skipped),
          });
        } else {
          toast.success(
            response.message || "Selected leaves cancelled successfully.",
          );
        }
        setErrorMessage("");
        setSkippedDetails([]);
        onClose();
        await onCancelled();
      }
    } catch (err) {
      const skipped = getApiSkippedMessages(err);
      setSkippedDetails(skipped);
      setErrorMessage(
        skipped.length > 0
          ? "No selected leaves could be cancelled."
          : getApiErrorMessage(err, "Could not cancel selected leaves."),
      );
    } finally {
      setIsCancelling(false);
    }
  }

  const count = leaves.length;
  const noun = count === 1 ? "request" : "requests";

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) handleClose();
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Cancel Selected Leaves</DialogTitle>
          <DialogDescription>
            Are you sure you want to cancel {count} selected leave {noun}?
          </DialogDescription>
        </DialogHeader>

        {errorMessage && (
          <Alert variant="destructive">
            <AlertCircleIcon />
            <AlertDescription>
              <p>{errorMessage}</p>
              {skippedDetails.length > 0 && (
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs">
                  {skippedDetails.map((detail, idx) => (
                    <li key={idx}>{detail}</li>
                  ))}
                </ul>
              )}
            </AlertDescription>
          </Alert>
        )}

        {leaves.length > 0 && <SelectedLeavesList leaves={leaves} />}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={isCancelling}
          >
            Keep
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirm}
            disabled={isCancelling || leaves.length === 0}
          >
            {isCancelling ? "Cancelling..." : `Confirm Cancel (${count})`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
