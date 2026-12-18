"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import {
  CalendarIcon,
  RotateCcwIcon,
  SearchIcon,
  XIcon,
  X,
} from "lucide-react";
import type { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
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
import { ConstraintOption } from "@/types/api";
import { Badge } from "@/components/ui/badge";

const MONTH_OPTIONS: ConstraintOption[] = [
  { value: "1", label: "January" },
  { value: "2", label: "February" },
  { value: "3", label: "March" },
  { value: "4", label: "April" },
  { value: "5", label: "May" },
  { value: "6", label: "June" },
  { value: "7", label: "July" },
  { value: "8", label: "August" },
  { value: "9", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];

function getYearOptions(): ConstraintOption[] {
  const currentYear = new Date().getFullYear();
  return [currentYear - 2, currentYear - 1, currentYear, currentYear + 1].map(
    (y) => ({ value: String(y), label: String(y) }),
  );
}

function parseDateValue(value?: string): Date | undefined {
  if (!value) return undefined;
  const parts = value.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return undefined;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function toIsoDate(value?: Date): string {
  if (!value) return "";
  return format(value, "yyyy-MM-dd");
}

export interface FilterSelectConfig {
  key: string;
  label: string;
  value: string;
  options: ConstraintOption[];
  onChange: (value: string) => void;
  allLabel?: string;
}

interface FilterBarProps {
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  month?: string;
  onMonthChange?: (value: string) => void;
  year?: string;
  onYearChange?: (value: string) => void;
  startDate?: string;
  endDate?: string;
  onDateRangeChange?: (startDate: string, endDate: string) => void;
  selects?: FilterSelectConfig[];
  onReset?: () => void;
  hasActiveFilters?: boolean;
}

export function FilterBar({
  search,
  onSearchChange,
  searchPlaceholder = "Search...",
  month,
  onMonthChange,
  year,
  onYearChange,
  startDate,
  endDate,
  onDateRangeChange,
  selects = [],
  onReset,
  hasActiveFilters = false,
}: FilterBarProps) {
  const [searchInput, setSearchInput] = useState(search ?? "");
  const yearOptions = getYearOptions();

  useEffect(() => {
    if (!onSearchChange) return;
    if (searchInput === (search ?? "")) return;
    const timer = setTimeout(() => {
      onSearchChange(searchInput);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, search, onSearchChange]);

  const selectedRange: DateRange | undefined =
    startDate || endDate
      ? {
          from: parseDateValue(startDate),
          to: parseDateValue(endDate),
        }
      : undefined;

  const dateRangeLabel =
    selectedRange?.from && selectedRange?.to
      ? `${format(selectedRange.from, "dd MMM")} - ${format(selectedRange.to, "dd MMM, yyyy")}`
      : selectedRange?.from
        ? `From ${format(selectedRange.from, "dd MMM, yyyy")}`
        : "Date range";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {onSearchChange && (
          <div className="relative min-w-52 flex-1 sm:max-w-64 sm:flex-initial">
            <SearchIcon className="absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={searchPlaceholder}
              className="pr-8 pl-9"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  onSearchChange("");
                }}
                className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2.5 -translate-y-1/2"
                aria-label="Clear search"
              >
                <XIcon className="size-3.5" />
              </button>
            )}
          </div>
        )}

        {selects.map((item) => (
          <Select
            key={item.key}
            value={item.value || "ALL"}
            onValueChange={item.onChange}
          >
            <SelectTrigger className="w-40" aria-label={item.label}>
              <SelectValue placeholder={item.label} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">
                {item.allLabel || `All ${item.label}`}
              </SelectItem>
              {item.options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ))}

        {onMonthChange && (
          <Select value={month || "ALL"} onValueChange={onMonthChange}>
            <SelectTrigger className="w-36" aria-label="Month">
              <SelectValue placeholder="Month" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Months</SelectItem>
              {MONTH_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {onYearChange && (
          <Select value={year || "ALL"} onValueChange={onYearChange}>
            <SelectTrigger className="w-28" aria-label="Year">
              <SelectValue placeholder="Year" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Years</SelectItem>
              {yearOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {onDateRangeChange && (
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="justify-start font-normal">
                <CalendarIcon className="size-4" />
                <span>{dateRangeLabel}</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-3" align="start">
              <Calendar
                mode="range"
                selected={selectedRange}
                onSelect={(range) => {
                  onDateRangeChange(
                    toIsoDate(range?.from),
                    toIsoDate(range?.to),
                  );
                }}
                numberOfMonths={1}
              />
              {(startDate || endDate) && (
                <div className="mt-2 flex justify-end border-t pt-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onDateRangeChange("", "")}
                  >
                    Clear dates
                  </Button>
                </div>
              )}
            </PopoverContent>
          </Popover>
        )}

        {onReset && hasActiveFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearchInput("");
              onReset();
            }}
          >
            <RotateCcwIcon className="size-3.5" />
            Reset
          </Button>
        )}
      </div>

      {hasActiveFilters && (
        <div className="flex flex-wrap gap-2">
          {search && onSearchChange && (
            <Badge variant="secondary" className="text-sm">
              <span>Search: {search}</span>
              <button
                type="button"
                className="text-muted-foreground hover:text-foreground transition-all"
                onClick={() => {
                  setSearchInput("");
                  onSearchChange("");
                }}
              >
                <X className="size-3.5" />
              </button>
            </Badge>
          )}

          {selects.map((item) => {
            if (!item.value || item.value === "ALL") return null;
            const label =
              item.options.find((option) => option.value === item.value)
                ?.label ?? item.value;
            return (
              <Badge key={item.key} variant="secondary" className="text-sm">
                <span>
                  {item.label}: {label}
                </span>
                <button
                  type="button"
                  className="text-muted-foreground hover:text-foreground transition-all"
                  onClick={() => item.onChange("ALL")}
                >
                  <X className="size-3.5" />
                </button>
              </Badge>
            );
          })}

          {month && month !== "ALL" && onMonthChange && (
            <Badge variant="secondary" className="text-sm">
              <span>
                Month:{" "}
                {MONTH_OPTIONS.find((option) => option.value === month)
                  ?.label ?? month}
              </span>
              <button
                type="button"
                className="text-muted-foreground hover:text-foreground transition-all"
                onClick={() => onMonthChange("ALL")}
              >
                <X className="size-3.5" />
              </button>
            </Badge>
          )}

          {year && year !== "ALL" && onYearChange && (
            <Badge variant="secondary" className="text-sm">
              <span>Year: {year}</span>
              <button
                type="button"
                className="text-muted-foreground hover:text-foreground transition-all"
                onClick={() => onYearChange("ALL")}
              >
                <X className="size-3.5" />
              </button>
            </Badge>
          )}

          {(startDate || endDate) && onDateRangeChange && (
            <Badge variant="secondary" className="text-sm">
              <span>{dateRangeLabel}</span>
              <button
                type="button"
                className="text-muted-foreground hover:text-foreground transition-all"
                onClick={() => onDateRangeChange("", "")}
              >
                <X className="size-3.5" />
              </button>
            </Badge>
          )}
        </div>
      )}
    </div>
  );
}
