"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertCircleIcon, ArrowLeftIcon } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { applyLeaveApi, getApiErrorMessage } from "@/lib/api/client";
import { useAppSelector } from "@/store/hooks";
import { LeaveType } from "@/types/api";

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getDurationDays(startDate: string, endDate: string): number {
  if (!startDate || !endDate) return 0;
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  const diff = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
  return diff > 0 ? diff : 0;
}

export default function EmployeeApplyLeavePage() {
  const router = useRouter();
  const { leave_types, max_description_length, allow_past_dates } =
    useAppSelector((state) => state.constraints.data);

  const [leaveType, setLeaveType] = useState<string>(
    leave_types[0]?.value ?? "CASUAL_LEAVE",
  );
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const todayStr = getTodayDateString();
  const durationDays = getDurationDays(startDate, endDate);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError("");
    setIsSubmitting(true);

    try {
      const response = await applyLeaveApi({
        leave_type: leaveType as LeaveType,
        start_date: startDate,
        end_date: endDate,
        description: description.trim(),
      });

      if (response.success) {
        toast.success(response.message || "Leave applied successfully.");
        router.push("/employee/leaves");
      }
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Could not submit leave request."));
    } finally {
      setIsSubmitting(false);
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
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <Alert variant="destructive">
              <AlertCircleIcon />
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          <FieldGroup className="gap-4">
            <Field>
              <FieldLabel htmlFor="leaveType">Leave type</FieldLabel>
              <Select value={leaveType} onValueChange={setLeaveType}>
                <SelectTrigger id="leaveType" className="w-full">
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
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="startDate">Start date</FieldLabel>
                <Input
                  id="startDate"
                  type="date"
                  min={allow_past_dates ? undefined : todayStr}
                  required
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    if (endDate && e.target.value > endDate) {
                      setEndDate(e.target.value);
                    }
                  }}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="endDate">End date</FieldLabel>
                <Input
                  id="endDate"
                  type="date"
                  min={startDate || (allow_past_dates ? undefined : todayStr)}
                  required
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </Field>
            </div>

            {durationDays > 0 && (
              <div>
                <Badge variant="outline">Duration: {durationDays} days</Badge>
              </div>
            )}

            <Field>
              <FieldLabel htmlFor="description">Reason</FieldLabel>
              <Textarea
                id="description"
                maxLength={max_description_length}
                required
                placeholder="Reason for leave..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <div className="text-muted-foreground flex justify-end text-xs">
                {description.length} / {max_description_length}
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
