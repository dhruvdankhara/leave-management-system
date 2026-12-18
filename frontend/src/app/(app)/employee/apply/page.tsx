"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { format } from "date-fns";
import { Controller, useForm, useWatch } from "react-hook-form";
import { AlertCircleIcon, ArrowLeftIcon, CalendarIcon } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { applyLeaveApi } from "@/lib/api/client";
import { applyApiErrors } from "@/lib/validations/auth";
import { getRequiredTextRules } from "@/lib/validations/leave";
import { useAppSelector } from "@/store/hooks";
import { LeaveType } from "@/types/api";

interface ApplyLeaveFormValues {
  leaveType: string;
  startDate: string;
  endDate: string;
  description: string;
}

function getTodayStart(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function parseDateValue(value?: string): Date | undefined {
  if (!value) return undefined;
  const parts = value.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return undefined;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  if (
    date.getFullYear() !== parts[0] ||
    date.getMonth() !== parts[1] - 1 ||
    date.getDate() !== parts[2]
  ) {
    return undefined;
  }
  return date;
}

function getDurationDays(startDate: string, endDate: string): number {
  const start = parseDateValue(startDate);
  const end = parseDateValue(endDate);
  if (!start || !end) return 0;
  const diff = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
  return diff > 0 ? diff : 0;
}

interface DatePickerFieldProps {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  error?: { message?: string };
  minDate?: Date;
  defaultMonth?: Date;
}

function DatePickerField({
  id,
  label,
  placeholder,
  value,
  onChange,
  onBlur,
  error,
  minDate,
  defaultMonth,
}: DatePickerFieldProps) {
  const [open, setOpen] = useState(false);
  const selectedDate = parseDateValue(value);

  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Popover
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen);
          if (!nextOpen) {
            onBlur();
          }
        }}
      >
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            aria-invalid={Boolean(error)}
            className={cn(
              "bg-input/50 hover:bg-input/70 dark:bg-input/50 dark:hover:bg-input/70 w-full justify-start border-transparent font-normal",
              !selectedDate && "text-muted-foreground",
            )}
          >
            <CalendarIcon className="size-4" />
            <span>
              {selectedDate
                ? format(selectedDate, "dd MMM, yyyy")
                : placeholder}
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={selectedDate}
            defaultMonth={selectedDate ?? defaultMonth}
            disabled={minDate ? { before: minDate } : undefined}
            onSelect={(date) => {
              onChange(date ? format(date, "yyyy-MM-dd") : "");
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
      <FieldError errors={[error]} />
    </Field>
  );
}

export default function EmployeeApplyLeavePage() {
  const router = useRouter();
  const { leave_types, max_description_length, allow_past_dates } =
    useAppSelector((state) => state.constraints.data);

  const [serverError, setServerError] = useState("");

  const {
    control,
    register,
    handleSubmit,
    setValue,
    setError,
    trigger,
    formState: { errors, isSubmitting, touchedFields, isSubmitted },
  } = useForm<ApplyLeaveFormValues>({
    mode: "onTouched",
    defaultValues: {
      leaveType: leave_types[0]?.value ?? "CASUAL_LEAVE",
      startDate: "",
      endDate: "",
      description: "",
    },
  });

  const [startDateValue = "", endDateValue = "", descriptionValue = ""] =
    useWatch({
      control,
      name: ["startDate", "endDate", "description"],
    });

  const today = getTodayStart();
  const startDateObj = parseDateValue(startDateValue);
  const endMinDate =
    startDateObj && (allow_past_dates || startDateObj >= today)
      ? startDateObj
      : allow_past_dates
        ? undefined
        : today;

  const durationDays = getDurationDays(startDateValue, endDateValue);

  async function onSubmit(values: ApplyLeaveFormValues) {
    setServerError("");

    try {
      const response = await applyLeaveApi({
        leave_type: values.leaveType as LeaveType,
        start_date: values.startDate,
        end_date: values.endDate,
        description: values.description.trim(),
      });

      if (response.success) {
        toast.success(response.message || "Leave applied successfully.");
        router.push("/employee/leaves");
      }
    } catch (err) {
      const message = applyApiErrors(
        err,
        setError,
        {
          leave_type: "leaveType",
          start_date: "startDate",
          end_date: "endDate",
          description: "description",
        },
        "Could not submit leave request.",
      );
      if (message) {
        setServerError(message);
      }
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-col items-start gap-3">
        <Button variant="outline" size="sm" asChild>
          <Link href="/employee/leaves">
            <ArrowLeftIcon />
            Back to My Leaves
          </Link>
        </Button>
        <h1 className="text-2xl font-bold">Apply for Leave</h1>
      </div>

      <div>
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-4"
        >
          {serverError && (
            <Alert variant="destructive">
              <AlertCircleIcon />
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          )}

          <FieldGroup className="gap-4">
            <Field data-invalid={Boolean(errors.leaveType)}>
              <FieldLabel htmlFor="leaveType">Leave type</FieldLabel>
              <Controller
                control={control}
                name="leaveType"
                rules={{
                  validate: (value) =>
                    value.trim().length > 0 || "Leave type is required.",
                }}
                render={({ field, fieldState }) => (
                  <Select
                    value={field.value}
                    onValueChange={(value) => {
                      field.onChange(value);
                      field.onBlur();
                    }}
                  >
                    <SelectTrigger
                      id="leaveType"
                      className="w-full"
                      aria-invalid={Boolean(fieldState.error)}
                      onBlur={field.onBlur}
                    >
                      <SelectValue placeholder="Select leave type" />
                    </SelectTrigger>
                    <SelectContent>
                      {leave_types.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError errors={[errors.leaveType]} />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Controller
                control={control}
                name="startDate"
                rules={{
                  required: "Start date is required.",
                  validate: (value) => {
                    const parsed = parseDateValue(value);
                    if (!parsed) return "Please select a valid start date.";
                    if (!allow_past_dates && parsed < today) {
                      return "Start date cannot be in the past.";
                    }
                    return true;
                  },
                }}
                render={({ field, fieldState }) => (
                  <DatePickerField
                    id="startDate"
                    label="Start date"
                    placeholder="Select start date"
                    value={field.value}
                    onChange={(nextStartDate) => {
                      field.onChange(nextStartDate);
                      if (
                        nextStartDate &&
                        endDateValue &&
                        nextStartDate > endDateValue
                      ) {
                        setValue("endDate", nextStartDate, {
                          shouldValidate: true,
                        });
                      } else if (
                        touchedFields.endDate ||
                        isSubmitted ||
                        endDateValue
                      ) {
                        void trigger("endDate");
                      }
                    }}
                    onBlur={field.onBlur}
                    error={fieldState.error}
                    minDate={allow_past_dates ? undefined : today}
                    defaultMonth={today}
                  />
                )}
              />

              <Controller
                control={control}
                name="endDate"
                rules={{
                  required: "End date is required.",
                  validate: (value) => {
                    const parsed = parseDateValue(value);
                    if (!parsed) return "Please select a valid end date.";
                    if (!allow_past_dates && parsed < today) {
                      return "End date cannot be in the past.";
                    }
                    if (startDateObj && parsed < startDateObj) {
                      return "End date cannot be earlier than start date.";
                    }
                    return true;
                  },
                }}
                render={({ field, fieldState }) => (
                  <DatePickerField
                    id="endDate"
                    label="End date"
                    placeholder="Select end date"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    error={fieldState.error}
                    minDate={endMinDate}
                    defaultMonth={startDateObj ?? today}
                  />
                )}
              />
            </div>

            {durationDays > 0 && (
              <div>
                <Badge variant="outline">Duration: {durationDays} days</Badge>
              </div>
            )}

            <Field data-invalid={Boolean(errors.description)}>
              <FieldLabel htmlFor="description">Reason</FieldLabel>
              <Textarea
                id="description"
                maxLength={max_description_length}
                placeholder="Reason for leave..."
                aria-invalid={Boolean(errors.description)}
                {...register(
                  "description",
                  getRequiredTextRules("Reason", max_description_length),
                )}
              />
              <div className="flex items-start justify-between gap-2">
                <FieldError errors={[errors.description]} />
                <div className="text-muted-foreground ml-auto text-xs">
                  {descriptionValue.length} / {max_description_length}
                </div>
              </div>
            </Field>
          </FieldGroup>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" asChild>
              <Link href="/employee/leaves">Cancel</Link>
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Submitting..." : "Submit Request"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
