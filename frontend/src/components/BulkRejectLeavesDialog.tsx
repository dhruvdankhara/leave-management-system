"use client";

import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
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
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { bulkRejectLeavesApi, getApiSkippedMessages } from "@/lib/api/client";
import { formatBulkSkippedDescription } from "@/lib/leave-utils";
import { applyApiErrors } from "@/lib/validations/auth";
import { getRequiredTextRules } from "@/lib/validations/leave";
import { useAppSelector } from "@/store/hooks";

interface BulkRejectLeaveFormValues {
  rejectionReason: string;
}

export function BulkRejectLeavesDialog({
  open,
  leaves,
  onClose,
  onRejected,
}: {
  open: boolean;
  leaves: LeaveDetailItem[];
  onClose: () => void;
  onRejected: () => Promise<void> | void;
}) {
  const maxLength = useAppSelector(
    (state) => state.constraints.data.max_rejection_reason_length,
  );
  const [skippedDetails, setSkippedDetails] = useState<string[]>([]);

  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<BulkRejectLeaveFormValues>({
    mode: "onTouched",
    defaultValues: {
      rejectionReason: "",
    },
  });

  const rejectionReasonValue = useWatch({
    control,
    name: "rejectionReason",
  });

  useEffect(() => {
    if (!open) {
      reset({ rejectionReason: "" });
    }
  }, [open, reset]);

  function handleClose() {
    if (isSubmitting) return;
    reset({ rejectionReason: "" });
    setSkippedDetails([]);
    onClose();
  }

  async function onSubmit(values: BulkRejectLeaveFormValues) {
    if (!leaves.length) return;

    clearErrors("root");
    setSkippedDetails([]);

    try {
      const response = await bulkRejectLeavesApi(
        leaves.map((leave) => leave.id),
        values.rejectionReason.trim(),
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
            response.message || "Selected leaves rejected successfully.",
          );
        }
        reset({ rejectionReason: "" });
        setSkippedDetails([]);
        onClose();
        await onRejected();
      }
    } catch (err) {
      const skipped = getApiSkippedMessages(err);
      if (skipped.length > 0) {
        setSkippedDetails(skipped);
        setError("root", {
          type: "server",
          message: "No selected leaves could be rejected.",
        });
        return;
      }

      const message = applyApiErrors(
        err,
        setError,
        {
          rejection_reason: "rejectionReason",
        },
        "Could not reject selected leaves.",
      );
      if (message) {
        setError("root", { type: "server", message });
      }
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
          <DialogTitle>Reject Selected Leaves</DialogTitle>
          <DialogDescription>
            Provide a reason for rejecting {count} selected leave {noun}.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-4"
        >
          {errors.root?.message && (
            <Alert variant="destructive">
              <AlertCircleIcon />
              <AlertDescription>
                <p>{errors.root.message}</p>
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

          <Field data-invalid={Boolean(errors.rejectionReason)}>
            <FieldLabel htmlFor="bulkRejectionReason">Reason</FieldLabel>
            <Textarea
              id="bulkRejectionReason"
              maxLength={maxLength}
              placeholder="Reason to reject the selected leave requests"
              aria-invalid={Boolean(errors.rejectionReason)}
              {...register(
                "rejectionReason",
                getRequiredTextRules("Rejection reason", maxLength),
              )}
            />
            <div className="flex items-start justify-between gap-2">
              <FieldError errors={[errors.rejectionReason]} />
              <div className="text-muted-foreground ml-auto text-xs">
                {(rejectionReasonValue ?? "").length} / {maxLength}
              </div>
            </div>
          </Field>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={isSubmitting || leaves.length === 0}
            >
              {isSubmitting ? "Rejecting..." : `Reject (${count})`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
