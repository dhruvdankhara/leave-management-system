"use client";

import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { DataPagination } from "@/components/DataPagination";
import { ProtectedRoute } from "@/components/ProtectedRoute";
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
} from "@/lib/api/client";
import { formatDisplayDate } from "@/lib/leave-utils";
import { useAppSelector } from "@/store/hooks";
import { AdminUserType, AssignableRoleType, PaginationMeta } from "@/types/api";
import { ROLE } from "@/types/constrains";

async function loadAdminUsers(page: number, pageSize: number, role: string) {
  const response = await getAllUsersApi({
    page,
    page_size: pageSize,
    role,
  });
  return {
    users: response.data?.users ?? [],
    pagination: response.data?.pagination ?? null,
  };
}

export default function AdminPage() {
  const { user: currentUser } = useAppSelector((state) => state.auth);
  const [users, setUsers] = useState<AdminUserType[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [updatingUserId, setUpdatingUserId] = useState<number | null>(null);

  async function fetchUsers() {
    setIsLoading(true);
    try {
      const data = await loadAdminUsers(page, pageSize, roleFilter);
      setUsers(data.users);
      setPagination(data.pagination);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to fetch users."));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    (async () => {
      setIsLoading(true);
      try {
        const data = await loadAdminUsers(page, pageSize, roleFilter);
        setUsers(data.users);
        setPagination(data.pagination);
      } catch (err) {
        toast.error(getApiErrorMessage(err, "Failed to fetch users."));
      } finally {
        setIsLoading(false);
      }
    })();
  }, [page, pageSize, roleFilter]);

  async function handleRoleChange(userId: number, newRole: AssignableRoleType) {
    setUpdatingUserId(userId);
    try {
      const response = await assignRoleApi(userId, newRole);
      if (response.success) {
        toast.success(response.message || "Role assigned successfully.");
        if (roleFilter === "ALL") {
          setUsers((prev) =>
            prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u)),
          );
        } else {
          await fetchUsers();
        }
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Could not update user role."));
    } finally {
      setUpdatingUserId(null);
    }
  }

  return (
    <ProtectedRoute allowedRoles={[ROLE.ADMIN]}>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Users</h1>
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchUsers()}
            disabled={isLoading}
          >
            <RefreshCw />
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
            <TabsTrigger value={ROLE.EMPLOYEE}>Employees</TabsTrigger>
            <TabsTrigger value={ROLE.MANAGER}>Managers</TabsTrigger>
            <TabsTrigger value={ROLE.ADMIN}>Admins</TabsTrigger>
          </TabsList>
        </Tabs>

        <div>
          {isLoading ? (
            <div>loading...</div>
          ) : users.length === 0 ? (
            <div className="text-muted-foreground py-10 text-center text-sm">
              No users found.
            </div>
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
                    <TableHead className="text-right">Assign Role</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((u) => {
                    return (
                      <TableRow key={u.id}>
                        <TableCell className="font-semibold">{u.id}</TableCell>
                        <TableCell className="font-semibold">{u.name}</TableCell>
                        <TableCell>{u.email}</TableCell>
                        <TableCell>
                          <Badge variant={"outline"}>
                            {u.role.toUpperCase()}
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
                        <TableCell className="text-right">
                          {currentUser?.id === u.id ? (
                            <span>Your account</span>
                          ) : u.role === ROLE.ADMIN ? (
                            <span>Super Admin</span>
                          ) : (
                            <div className="inline-flex justify-end">
                              <Select
                                value={u.role}
                                disabled={updatingUserId === u.id}
                                onValueChange={(value) => {
                                  if (
                                    value === ROLE.EMPLOYEE ||
                                    value === ROLE.MANAGER
                                  ) {
                                    handleRoleChange(
                                      u.id,
                                      value as AssignableRoleType,
                                    );
                                  }
                                }}
                              >
                                <SelectTrigger size="sm" className="w-36">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value={ROLE.EMPLOYEE}>
                                    Employee
                                  </SelectItem>
                                  <SelectItem value={ROLE.MANAGER}>
                                    Manager
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          )}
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
    </ProtectedRoute>
  );
}
