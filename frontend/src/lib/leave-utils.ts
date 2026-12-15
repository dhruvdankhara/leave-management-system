import { format } from "date-fns";
import { LEAVE_STATUS } from "@/types/constrains";

export function formatLeaveStatusLabel(status: string): string {
  switch (status) {
    case LEAVE_STATUS.PENDING:
      return "Pending";
    case LEAVE_STATUS.APPROVED:
      return "Approved";
    case LEAVE_STATUS.REJECTED:
      return "Rejected";
    case LEAVE_STATUS.CANCELLED:
      return "Cancelled";
    default:
      return status;
  }
}

export function formatDisplayDate(
  value: string | Date | null | undefined,
): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return format(date, "dd MMM, yyyy");
}
