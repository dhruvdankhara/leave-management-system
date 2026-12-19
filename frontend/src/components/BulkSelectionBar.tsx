"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

interface BulkSelectionBarProps {
  selectedCount: number;
  totalSelectable: number;
  onClear: () => void;
  actions: ReactNode;
  isBusy?: boolean;
}

export function BulkSelectionBar({
  selectedCount,
  totalSelectable,
  onClear,
  actions,
  isBusy = false,
}: BulkSelectionBarProps) {
  const isVisible = selectedCount > 0;

  return (
    <div
      aria-hidden={!isVisible}
      className={`bg-background fixed bottom-4 left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-full border px-5 py-2.5 shadow-lg transition-all duration-300 ease-out motion-reduce:transition-none ${
        isVisible
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-full opacity-0"
      }`}
    >
      <p className="shrink-0 text-sm font-medium whitespace-nowrap">
        Selected: {selectedCount} / {totalSelectable}
      </p>

      <Separator orientation="vertical" className="h-5" />

      <div className="flex shrink-0 items-center gap-2">{actions}</div>

      <Separator orientation="vertical" className="h-5" />

      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="text-destructive shrink-0 hover:underline"
        onClick={onClear}
        disabled={isBusy}
      >
        Clear Selection
      </Button>
    </div>
  );
}
