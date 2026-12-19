import { format } from "date-fns";
import { BulkLeaveSkippedItem, ConstraintOption } from "@/types/api";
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

export function formatDateRangeLabel(
  startDate: string,
  endDate: string,
): string {
  const start = formatDisplayDate(startDate);
  const end = formatDisplayDate(endDate);
  return `${start} – ${end}`;
}

export function formatBulkSkippedDescription(
  skipped: BulkLeaveSkippedItem[],
): string | undefined {
  if (!skipped.length) return undefined;
  const lines = skipped.slice(0, 3).map((item) => {
    if (item.employee_name && item.start_date && item.end_date) {
      return `${item.employee_name} (${formatDateRangeLabel(item.start_date, item.end_date)}): ${item.reason}`;
    }
    return item.reason;
  });
  const remaining = skipped.length - lines.length;
  if (remaining > 0) {
    lines.push(`+${remaining} more`);
  }
  return lines.join(" · ");
}
