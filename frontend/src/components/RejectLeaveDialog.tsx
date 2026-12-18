"use client";

import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { AlertCircleIcon } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { rejectLeaveApi } from "@/lib/api/client";
import { applyApiErrors } from "@/lib/validations/auth";
import { getRequiredTextRules } from "@/lib/validations/leave";
import { useAppSelector } from "@/store/hooks";

interface RejectLeaveFormValues {
  rejectionReason: string;
}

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

  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<RejectLeaveFormValues>({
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
    if (!leaveId) {
      reset({ rejectionReason: "" });
    }
  }, [leaveId, reset]);

  function handleClose() {
    if (isSubmitting) return;
    reset({ rejectionReason: "" });
    onClose();
  }

  async function onSubmit(values: RejectLeaveFormValues) {
    if (!leaveId) return;

    clearErrors("root");
    try {
      const response = await rejectLeaveApi(
        leaveId,
        values.rejectionReason.trim(),
      );
      if (response.success) {
        toast.success("Leave rejected successfully");
        reset({ rejectionReason: "" });
        onClose();
        await onRejected();
      }
    } catch (err) {
      const message = applyApiErrors(
        err,
        setError,
        {
          rejection_reason: "rejectionReason",
        },
        "Could not reject leave",
      );
      if (message) {
        setError("root", { type: "server", message });
      }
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

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-4"
        >
          {errors.root?.message && (
            <Alert variant="destructive">
              <AlertCircleIcon />
              <AlertDescription>{errors.root.message}</AlertDescription>
            </Alert>
          )}

          <Field data-invalid={Boolean(errors.rejectionReason)}>
            <FieldLabel htmlFor="rejectionReason">Reason</FieldLabel>
            <Textarea
              id="rejectionReason"
              maxLength={maxLength}
              placeholder="Reason to reject the leave request"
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
            <Button type="submit" variant="destructive" disabled={isSubmitting}>
              {isSubmitting ? "Rejecting..." : "Confirm Rejection"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
