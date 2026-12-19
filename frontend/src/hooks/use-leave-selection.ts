"use client";

import { useCallback, useMemo, useState } from "react";
import { LEAVE_STATUS } from "@/types/constrains";

interface SelectableLeave {
  id: number;
  status: string;
}

export function useLeaveSelection<T extends SelectableLeave>(leaves: T[]) {
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  const pendingLeaves = useMemo(
    () => leaves.filter((leave) => leave.status === LEAVE_STATUS.PENDING),
    [leaves],
  );

  const selectedLeaves = useMemo(
    () => pendingLeaves.filter((leave) => selectedIds.has(leave.id)),
    [pendingLeaves, selectedIds],
  );

  const selectedIdSet = useMemo(
    () => new Set(selectedLeaves.map((leave) => leave.id)),
    [selectedLeaves],
  );

  const selectedCount = selectedLeaves.length;
  const totalSelectable = pendingLeaves.length;
  const hasSelectable = totalSelectable > 0;
  const hasSelection = selectedCount > 0;
  const allSelected = hasSelectable && selectedCount === totalSelectable;

  const toggleAll = useCallback(
    (checked: boolean) => {
      if (checked) {
        setSelectedIds(new Set(pendingLeaves.map((leave) => leave.id)));
      } else {
        setSelectedIds(new Set());
      }
    },
    [pendingLeaves],
  );

  const toggleRow = useCallback((id: number, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  const isSelected = useCallback(
    (id: number) => selectedIdSet.has(id),
    [selectedIdSet],
  );

  return {
    selectedLeaves,
    selectedCount,
    totalSelectable,
    hasSelectable,
    hasSelection,
    allSelected,
    isSelected,
    toggleAll,
    toggleRow,
    clearSelection,
  };
}
