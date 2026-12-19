"use client";

import type { LeaveDetailItem } from "@/components/LeaveDetailsDialog";
import { formatDateRangeLabel, formatLeaveTypeLabel } from "@/lib/leave-utils";
import { useAppSelector } from "@/store/hooks";

export function SelectedLeavesList({ leaves }: { leaves: LeaveDetailItem[] }) {
  const leaveTypes = useAppSelector(
    (state) => state.constraints.data.leave_types,
  );

  return (
    <div className="max-h-52 divide-y overflow-y-auto rounded-xl border">
      {leaves.map((leave) => (
        <div
          key={leave.id}
          className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
        >
          <div className="min-w-0">
            <p className="truncate font-medium">
              {leave.user
                ? leave.user.name
                : formatLeaveTypeLabel(leave.leave_type, leaveTypes)}
            </p>
            <p className="text-muted-foreground truncate text-xs">
              {leave.user
                ? `${formatLeaveTypeLabel(leave.leave_type, leaveTypes)} · ${formatDateRangeLabel(leave.start_date, leave.end_date)}`
                : formatDateRangeLabel(leave.start_date, leave.end_date)}
            </p>
          </div>
          <span className="text-muted-foreground shrink-0 text-xs">
            {leave.duration} days
          </span>
        </div>
      ))}
    </div>
  );
}
