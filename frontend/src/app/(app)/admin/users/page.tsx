"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { RefreshCwIcon } from "lucide-react";
import { toast } from "sonner";
import { DataPagination } from "@/components/DataPagination";
import { FilterBar } from "@/components/FilterBar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  assignRoleApi,
  getAllUsersApi,
  getApiErrorMessage,
  toggleUserStatusApi,
} from "@/lib/api/client";
import { formatDisplayDate, formatRoleLabel } from "@/lib/leave-utils";
import { useAppSelector } from "@/store/hooks";
import { AdminUserType, AssignableRoleType, PaginationMeta } from "@/types/api";
import { ROLE } from "@/types/constrains";

export default function AdminUsersPage() {
  const { user: currentUser } = useAppSelector((state) => state.auth);
  const {
    roles,
    assignable_roles,
    user_statuses,
    pagination: paginationConfig,
  } = useAppSelector((state) => state.constraints.data);

  const [users, setUsers] = useState<AdminUserType[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [isActiveFilter, setIsActiveFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [month, setMonth] = useState("ALL");
  const [year, setYear] = useState("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(paginationConfig.default_page_size);
  const [updatingUserId, setUpdatingUserId] = useState<number | null>(null);

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await getAllUsersApi({
        page,
        page_size: pageSize,
        role: roleFilter,
        is_active: isActiveFilter,
        search,
        month,
        year,
        start_date: startDate,
        end_date: endDate,
      });
      setUsers(response.data?.users ?? []);
      setPagination(response.data?.pagination ?? null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to fetch users."));
    } finally {
      setIsLoading(false);
    }
  }, [
    page,
    pageSize,
    roleFilter,
    isActiveFilter,
    search,
    month,
    year,
    startDate,
    endDate,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchUsers();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchUsers]);

  async function handleRoleChange(userId: number, newRole: AssignableRoleType) {
    setUpdatingUserId(userId);
    try {
      const response = await assignRoleApi(userId, newRole);
      if (response.success) {
        toast.success(response.message || "Role assigned successfully.");
        await fetchUsers();
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Could not update user role."));
    } finally {
      setUpdatingUserId(null);
    }
  }

  async function handleToggleStatus(userId: number) {
    setUpdatingUserId(userId);
    try {
      const response = await toggleUserStatusApi(userId);
      if (response.success) {
        toast.success(response.message || "User status updated.");
        setUsers((prev) =>
          prev.map((u) =>
            u.id === userId ? { ...u, is_active: response.data.is_active } : u,
          ),
        );
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Could not update user status."));
    } finally {
      setUpdatingUserId(null);
    }
  }

  const hasActiveFilters =
    roleFilter !== "ALL" ||
    isActiveFilter !== "ALL" ||
    Boolean(search) ||
    month !== "ALL" ||
    year !== "ALL" ||
    Boolean(startDate) ||
    Boolean(endDate);

  function handleReset() {
    setRoleFilter("ALL");
    setIsActiveFilter("ALL");
    setSearch("");
    setMonth("ALL");
    setYear("ALL");
    setStartDate("");
    setEndDate("");
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Users</h1>
        <Button
          variant="outline"
          size="sm"
          onClick={fetchUsers}
          disabled={isLoading}
        >
          <RefreshCwIcon className={`${isLoading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <Tabs
        value={roleFilter}
        onValueChange={(value) => {
          setRoleFilter(value);
          setPage(1);
        }}
      >
        <TabsList>
          <TabsTrigger value="ALL">All</TabsTrigger>
          {roles.map((r) => (
            <TabsTrigger key={r.value} value={r.value}>
              {r.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <FilterBar
        search={search}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        searchPlaceholder="Search name or email..."
        selects={[
          {
            key: "is_active",
            label: "Status",
            value: isActiveFilter,
            options: user_statuses,
            onChange: (value) => {
              setIsActiveFilter(value);
              setPage(1);
            },
            allLabel: "All Statuses",
          },
        ]}
        month={month}
        onMonthChange={(value) => {
          setMonth(value);
          setPage(1);
        }}
        year={year}
        onYearChange={(value) => {
          setYear(value);
          setPage(1);
        }}
        startDate={startDate}
        endDate={endDate}
        onDateRangeChange={(start, end) => {
          setStartDate(start);
          setEndDate(end);
          setPage(1);
        }}
        onReset={handleReset}
        hasActiveFilters={hasActiveFilters}
      />

      <div>
        {isLoading ? (
          <div className="py-10 text-center text-sm">Loading...</div>
        ) : users.length === 0 ? (
          <div className="py-10 text-center text-sm">No users found.</div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead>Assign Role</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => {
                  const isSelf = currentUser?.id === u.id;
                  const isSuperAdmin = u.role === ROLE.ADMIN;
                  const canManage = !isSelf && !isSuperAdmin;

                  return (
                    <TableRow key={u.id}>
                      <TableCell className="font-semibold">{u.id}</TableCell>
                      <TableCell className="font-semibold">
                        <Link
                          href={`/admin/users/${u.id}`}
                          className="hover:underline"
                        >
                          {u.name}
                        </Link>
                      </TableCell>
                      <TableCell>{u.email}</TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {formatRoleLabel(u.role, roles)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={u.is_active ? "default" : "destructive"}
                        >
                          {u.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>{formatDisplayDate(u.created_at)}</TableCell>
                      <TableCell>
                        {!canManage ? (
                          <span className="text-muted-foreground text-xs">
                            {isSelf ? "Your account" : "Super Admin"}
                          </span>
                        ) : (
                          <Select
                            value={u.role}
                            disabled={updatingUserId === u.id}
                            onValueChange={(value) => {
                              handleRoleChange(
                                u.id,
                                value as AssignableRoleType,
                              );
                            }}
                          >
                            <SelectTrigger size="sm" className="w-36">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {assignable_roles.map((r) => (
                                <SelectItem key={r.value} value={r.value}>
                                  {r.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-2">
                          {canManage && (
                            <Button
                              variant={u.is_active ? "destructive" : "outline"}
                              size="sm"
                              disabled={updatingUserId === u.id}
                              onClick={() => handleToggleStatus(u.id)}
                            >
                              {u.is_active ? "Deactivate" : "Activate"}
                            </Button>
                          )}
                          <Button variant="outline" size="sm" asChild>
                            <Link href={`/admin/users/${u.id}`}>Details</Link>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            <DataPagination
              pagination={pagination}
              onPageChange={setPage}
              onPageSizeChange={(nextPageSize) => {
                setPageSize(nextPageSize);
                setPage(1);
              }}
              isLoading={isLoading}
            />
          </>
        )}
      </div>
    </div>
  );
}
