"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowRightIcon, RefreshCwIcon } from "lucide-react";
import { toast } from "sonner";
import { FilterBar } from "@/components/FilterBar";
import { StatCard } from "@/components/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getAdminDashboardApi, getApiErrorMessage } from "@/lib/api/client";
import { formatDisplayDate, formatRoleLabel } from "@/lib/leave-utils";
import { useAppSelector } from "@/store/hooks";
import { AdminDashboardType } from "@/types/api";

export default function AdminDashboardPage() {
  const roles = useAppSelector((state) => state.constraints.data.roles);
  const [dashboard, setDashboard] = useState<AdminDashboardType | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [month, setMonth] = useState("ALL");
  const [year, setYear] = useState("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const fetchDashboard = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await getAdminDashboardApi({
        month,
        year,
        start_date: startDate,
        end_date: endDate,
      });
      setDashboard(response.data);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to load admin dashboard."));
    } finally {
      setIsLoading(false);
    }
  }, [month, year, startDate, endDate]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchDashboard();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchDashboard]);

  const hasActiveFilters =
    month !== "ALL" || year !== "ALL" || Boolean(startDate) || Boolean(endDate);

  function handleReset() {
    setMonth("ALL");
    setYear("ALL");
    setStartDate("");
    setEndDate("");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Admin Dashboard</h1>
        <Button variant="outline" onClick={fetchDashboard} disabled={isLoading}>
          <RefreshCwIcon className={`${isLoading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <FilterBar
        month={month}
        onMonthChange={setMonth}
        year={year}
        onYearChange={setYear}
        startDate={startDate}
        endDate={endDate}
        onDateRangeChange={(start, end) => {
          setStartDate(start);
          setEndDate(end);
        }}
        onReset={handleReset}
        hasActiveFilters={hasActiveFilters}
      />

      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard
          title="Total Users"
          value={dashboard?.total_users ?? 0}
          subtitle={`${dashboard?.active_users ?? 0} active, ${dashboard?.inactive_users ?? 0} inactive`}
          isLoading={isLoading}
        />
        <StatCard
          title="Employees"
          value={dashboard?.employees_count ?? 0}
          isLoading={isLoading}
        />
        <StatCard
          title="Managers"
          value={dashboard?.managers_count ?? 0}
          isLoading={isLoading}
        />
        <StatCard
          title="Total Leaves"
          value={dashboard?.leave_summary.total ?? 0}
          isLoading={isLoading}
        />
        <StatCard
          title="Pending Leaves"
          value={dashboard?.leave_summary.pending ?? 0}
          subtitle={`${dashboard?.leave_summary.approved ?? 0} approved, ${dashboard?.leave_summary.rejected ?? 0} rejected`}
          isLoading={isLoading}
        />
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-lg font-semibold">Recent Users</h3>
          <Button variant="ghost" className="hover:underline" size="sm" asChild>
            <Link href="/admin/users">
              View all
              <ArrowRightIcon />
            </Link>
          </Button>
        </div>
        <div>
          {isLoading ? (
            <div className="py-6 text-center text-sm">Loading...</div>
          ) : !dashboard?.recent_users.length ? (
            <div className="py-6 text-center text-sm">
              No users found for the selected filter.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dashboard.recent_users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-semibold">{u.id}</TableCell>
                    <TableCell className="font-medium">{u.name}</TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {formatRoleLabel(u.role, roles)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={u.is_active ? "default" : "destructive"}>
                        {u.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatDisplayDate(u.created_at)}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/admin/users/${u.id}`}>View</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </div>
    </div>
  );
}
