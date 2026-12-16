"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";

import { DataPagination } from "@/components/DataPagination";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  getApiErrorMessage,
  getManagerEmployeesApi,
  getManagerEmployeeStatsApi,
} from "@/lib/api/client";
import {
  formatDisplayDate,
  formatLeaveStatusLabel,
  getStatusBadgeVariant,
} from "@/lib/leave-utils";
import {
  ManagerEmployeeStatsApiType,
  ManagerEmployeeType,
  PaginationMeta,
} from "@/types/api";
import { ROLE } from "@/types/constrains";

async function loadManagerEmployees(page: number, pageSize: number) {
  const response = await getManagerEmployeesApi({ page, page_size: pageSize });
  return {
    employees: response.data?.employees ?? [],
    pagination: response.data?.pagination ?? null,
  };
}

export default function ManagerEmployeesPage() {
  const [employees, setEmployees] = useState<ManagerEmployeeType[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isLoading, setIsLoading] = useState(true);

  const [selectedEmployee, setSelectedEmployee] =
    useState<ManagerEmployeeType | null>(null);
  const [employeeStats, setEmployeeStats] =
    useState<ManagerEmployeeStatsApiType | null>(null);
  const [statsPageSize, setStatsPageSize] = useState(5);
  const [isStatsLoading, setIsStatsLoading] = useState(false);

  async function fetchEmployees() {
    setIsLoading(true);
    try {
      const data = await loadManagerEmployees(page, pageSize);
      setEmployees(data.employees);
      setPagination(data.pagination);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to fetch employees"));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    (async () => {
      setIsLoading(true);
      try {
        const data = await loadManagerEmployees(page, pageSize);
        setEmployees(data.employees);
        setPagination(data.pagination);
      } catch (err) {
        toast.error(getApiErrorMessage(err, "Failed to fetch employees"));
      } finally {
        setIsLoading(false);
      }
    })();
  }, [page, pageSize]);

  async function fetchEmployeeStats(
    employeeId: number,
    targetPage: number,
    targetPageSize: number,
  ) {
    setIsStatsLoading(true);
    try {
      const response = await getManagerEmployeeStatsApi(employeeId, {
        page: targetPage,
        page_size: targetPageSize,
      });
      setEmployeeStats(response.data);
    } catch (err) {
      toast.error(
        getApiErrorMessage(err, "Failed to fetch employee leave statistics"),
      );
      setSelectedEmployee(null);
    } finally {
      setIsStatsLoading(false);
    }
  }

  async function handleSelectEmployee(employee: ManagerEmployeeType) {
    setSelectedEmployee(employee);
    setEmployeeStats(null);
    await fetchEmployeeStats(employee.id, 1, statsPageSize);
  }

  return (
    <ProtectedRoute allowedRoles={[ROLE.MANAGER]}>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Employee Leave Statistics</h1>
          <div className="flex items-center gap-2">
            <Button variant="outline" asChild>
              <Link href="/manager">
                <ArrowLeft />
                Leaves
              </Link>
            </Button>
            <Button
              variant="outline"
              onClick={() => fetchEmployees()}
              disabled={isLoading}
            >
              Refresh
            </Button>
          </div>
        </div>

        <div>
          {isLoading ? (
            <div>Loading...</div>
          ) : employees.length === 0 ? (
            <div>No employees found.</div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Joined</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {employees.map((employee) => (
                    <TableRow
                      key={employee.id}
                      className="cursor-pointer"
                      onClick={() => handleSelectEmployee(employee)}
                    >
                      <TableCell className="font-bold">{employee.id}</TableCell>
                      <TableCell className="font-semibold">
                        {employee.name}
                      </TableCell>
                      <TableCell>{employee.email}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            employee.is_active ? "default" : "destructive"
                          }
                        >
                          {employee.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {formatDisplayDate(employee.created_at)}
                      </TableCell>
                    </TableRow>
                  ))}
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

        <Dialog
          open={Boolean(selectedEmployee)}
          onOpenChange={(open) => {
            if (!open) {
              setSelectedEmployee(null);
              setEmployeeStats(null);
            }
          }}
        >
          <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-4xl">
            <DialogHeader>
              <DialogTitle>{selectedEmployee?.name} - Leave Stats</DialogTitle>
            </DialogHeader>

            {isStatsLoading ? (
              <div>Loading...</div>
            ) : (
              employeeStats && (
                <div className="space-y-6">
                  <div className="grid grid-cols-5 gap-3">
                    <Card size="sm">
                      <CardHeader>
                        <CardTitle>Remaining</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-xl font-bold">
                          {employeeStats.stats.remaining_leave} /{" "}
                          {employeeStats.stats.annual_leave_limit}
                        </p>
                      </CardContent>
                    </Card>

                    <Card size="sm">
                      <CardHeader>
                        <CardTitle>Used</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-xl font-bold">
                          {employeeStats.stats.used_leaves}
                        </p>
                      </CardContent>
                    </Card>

                    <Card size="sm">
                      <CardHeader>
                        <CardTitle>Approved</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-xl font-bold">
                          {employeeStats.stats.approved_leaves}
                        </p>
                      </CardContent>
                    </Card>

                    <Card size="sm">
                      <CardHeader>
                        <CardTitle>Pending</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-xl font-bold">
                          {employeeStats.stats.pending_leaves}
                        </p>
                      </CardContent>
                    </Card>

                    <Card size="sm">
                      <CardHeader>
                        <CardTitle>Rejected</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-xl font-bold">
                          {employeeStats.stats.rejected_leaves}
                        </p>
                      </CardContent>
                    </Card>
                  </div>

                  <div className="space-y-2">
                    <h3 className="font-bold">Past Leaves</h3>
                    {employeeStats.leaves.length === 0 ? (
                      <p>No leave records found.</p>
                    ) : (
                      <>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>ID</TableHead>
                              <TableHead>Type</TableHead>
                              <TableHead>Dates</TableHead>
                              <TableHead>Duraetion</TableHead>
                              <TableHead>Reason</TableHead>
                              <TableHead>Status</TableHead>
                              <TableHead>Applied</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {employeeStats.leaves.map((leave) => (
                              <TableRow key={leave.id}>
                                <TableCell className="font-bold">
                                  {leave.id}
                                </TableCell>
                                <TableCell>
                                  {leave.leave_type
                                    .split("_")
                                    .join(" ")
                                    .toLowerCase()}
                                </TableCell>
                                <TableCell>
                                  <p>{formatDisplayDate(leave.start_date)}</p>
                                  <p>{formatDisplayDate(leave.end_date)}</p>
                                </TableCell>
                                <TableCell>
                                  {leave.duration}{" "}
                                  {leave.duration === 1 ? "day" : "days"}
                                </TableCell>
                                <TableCell className="max-w-xs">
                                  <p className="truncate">
                                    {leave.description}
                                  </p>
                                </TableCell>
                                <TableCell>
                                  <Badge
                                    variant={getStatusBadgeVariant(
                                      leave.status,
                                    )}
                                  >
                                    {formatLeaveStatusLabel(leave.status)}
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  {formatDisplayDate(leave.created_at)}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>

                        <DataPagination
                          pagination={employeeStats.pagination}
                          pageSizeOptions={[5, 10, 20]}
                          onPageChange={(nextPage) => {
                            if (selectedEmployee) {
                              fetchEmployeeStats(
                                selectedEmployee.id,
                                nextPage,
                                statsPageSize,
                              );
                            }
                          }}
                          onPageSizeChange={(nextPageSize) => {
                            setStatsPageSize(nextPageSize);
                            if (selectedEmployee) {
                              fetchEmployeeStats(
                                selectedEmployee.id,
                                1,
                                nextPageSize,
                              );
                            }
                          }}
                          isLoading={isStatsLoading}
                        />
                      </>
                    )}
                  </div>
                </div>
              )
            )}

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setSelectedEmployee(null);
                  setEmployeeStats(null);
                }}
              >
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </ProtectedRoute>
  );
}
