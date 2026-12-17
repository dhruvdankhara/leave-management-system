import { format } from "date-fns";
import { ConstraintOption } from "@/types/api";
import { LEAVE_STATUS } from "@/types/constrains";

export function getStatusBadgeVariant(status: string) {
  if (status === LEAVE_STATUS.APPROVED) return "default";
  if (status === LEAVE_STATUS.REJECTED) return "destructive";
  if (status === LEAVE_STATUS.PENDING) return "secondary";
  return "outline";
}

export function formatOptionLabel(
  value: string,
  options?: ConstraintOption[],
): string {
  const match = options?.find((item) => item.value === value);
  if (match) return match.label;
  return value
    .split("_")
    .map((part) =>
      part ? part.charAt(0).toUpperCase() + part.slice(1).toLowerCase() : "",
    )
    .join(" ");
}

export function formatLeaveStatusLabel(
  status: string,
  options?: ConstraintOption[],
): string {
  return formatOptionLabel(status, options);
}

export function formatLeaveTypeLabel(
  leaveType: string,
  options?: ConstraintOption[],
): string {
  return formatOptionLabel(leaveType, options);
}

export function formatRoleLabel(
  role: string,
  options?: ConstraintOption[],
): string {
  return formatOptionLabel(role, options);
}

export function formatDisplayDate(
  value: string | Date | null | undefined,
): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return format(date, "dd MMM, yyyy");
}
