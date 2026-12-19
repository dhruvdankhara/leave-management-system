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
  bulkApproveLeavesApi,
  getApiErrorMessage,
  getApiSkippedMessages,
} from "@/lib/api/client";
import { formatBulkSkippedDescription } from "@/lib/leave-utils";

export function BulkApproveLeavesDialog({
  open,
  leaves,
  onClose,
  onApproved,
}: {
  open: boolean;
  leaves: LeaveDetailItem[];
  onClose: () => void;
  onApproved: () => Promise<void> | void;
}) {
  const [isApproving, setIsApproving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [skippedDetails, setSkippedDetails] = useState<string[]>([]);

  function handleClose() {
    if (isApproving) return;
    setErrorMessage("");
    setSkippedDetails([]);
    onClose();
  }

  async function handleConfirm() {
    if (!leaves.length) return;

    setIsApproving(true);
    setErrorMessage("");
    setSkippedDetails([]);

    try {
      const response = await bulkApproveLeavesApi(
        leaves.map((leave) => leave.id),
      );
      if (response.success) {
        const skipped = response.data?.skipped ?? [];
        const hasIssues =
          skipped.length > 0 || (response.data?.email_failed_count ?? 0) > 0;
        if (hasIssues) {
          toast.warning(response.message || "Some leaves were skipped.", {
            description: formatBulkSkippedDescription(skipped),
          });
        } else {
          toast.success(
            response.message || "Selected leaves approved successfully.",
          );
        }
        setErrorMessage("");
        setSkippedDetails([]);
        onClose();
        await onApproved();
      }
    } catch (err) {
      const skipped = getApiSkippedMessages(err);
      setSkippedDetails(skipped);
      setErrorMessage(
        skipped.length > 0
          ? "No selected leaves could be approved."
          : getApiErrorMessage(err, "Could not approve selected leaves."),
      );
    } finally {
      setIsApproving(false);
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
          <DialogTitle>Approve Selected Leaves</DialogTitle>
          <DialogDescription>
            Are you sure you want to approve {count} selected leave {noun}?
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
            disabled={isApproving}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleConfirm}
            disabled={isApproving || leaves.length === 0}
          >
            {isApproving ? "Approving..." : `Approve (${count})`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
