import axios from "axios";
import { toast } from "sonner";
import {
  AdminDashboardType,
  AdminUserDetailApiType,
  AdminUsersApiType,
  ApiErrorResponse,
  ApiResponse,
  ApplyLeavePayload,
  ApplyLeaveResponseType,
  AssignableRoleType,
  AssignRoleResponseType,
  BulkApproveLeavesResponseType,
  BulkCancelLeavesResponseType,
  BulkRejectLeavesResponseType,
  CancelLeaveResponseType,
  ConstraintsType,
  DateFilterParams,
  EmployeeDashboardType,
  EmployeeLeavesApiType,
  GetMeApiType,
  LeaveFilterParams,
  LoginApiResponseType,
  LoginPayload,
  ManagerDashboardType,
  ManagerEmployeesApiType,
  ManagerEmployeeStatsApiType,
  ManagerLeaveActionResponseType,
  ManagerLeavesApiType,
  RegisterApiResponseType,
  RegisterPayload,
  ToggleUserStatusResponseType,
  UpdateProfilePayload,
  UserFilterParams,
  VerifyOtpResponseType,
} from "@/types/api";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api",
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isCancel(error)) {
      return Promise.reject(error);
    }

    if (axios.isAxiosError(error) && process.env.NODE_ENV !== "production") {
      console.warn(
        `[API Error] ${error.config?.method?.toUpperCase()} ${error.config?.url} -> ${error.response?.status || "Network Error"}:`,
        error.response?.data?.message || error.message,
      );
    }

    const requestUrl = error.config?.url || "";
    if (error.response?.status === 401 && !requestUrl.includes("/auth/me/")) {
      toast.error("Please login again to continue.");
    }

    const fallback: ApiErrorResponse = {
      success: false,
      message: error.message || "Network error occurred",
      errors: null,
    };

    return Promise.reject(error.response?.data ?? fallback);
  },
);

function cleanParams<T extends object>(params?: T) {
  if (!params) return undefined;
  const cleaned: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(params)) {
    if (
      value !== undefined &&
      value !== null &&
      value !== "" &&
      value !== "ALL"
    ) {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

export function getApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (!error || typeof error !== "object") {
    return fallback;
  }

  const err = error as Partial<ApiErrorResponse>;
  if (err.errors && typeof err.errors === "object") {
    const firstKey = Object.keys(err.errors)[0];
    const firstMessages = firstKey ? err.errors[firstKey] : undefined;
    if (Array.isArray(firstMessages) && firstMessages.length > 0) {
      return firstMessages[0];
    }
  }

  if (typeof err.message === "string" && err.message.trim().length > 0) {
    return err.message;
  }

  return fallback;
}

export function getApiSkippedMessages(error: unknown): string[] {
  if (!error || typeof error !== "object") {
    return [];
  }

  const err = error as Partial<ApiErrorResponse>;
  const skipped = err.errors?.skipped;
  if (!Array.isArray(skipped)) {
    return [];
  }

  return skipped.filter(
    (item): item is string =>
      typeof item === "string" && item.trim().length > 0,
  );
}

export const getConstraintsApi = async (): Promise<
  ApiResponse<ConstraintsType>
> => {
  const response = await api.get<ApiResponse<ConstraintsType>>("/constraints/");
  return response.data;
};

export const registerApi = async (
  payload: RegisterPayload,
): Promise<ApiResponse<RegisterApiResponseType>> => {
  const response = await api.post<ApiResponse<RegisterApiResponseType>>(
    "/auth/register/",
    payload,
  );
  return response.data;
};

export const loginApi = async (
  payload: LoginPayload,
): Promise<ApiResponse<LoginApiResponseType>> => {
  const response = await api.post<ApiResponse<LoginApiResponseType>>(
    "/auth/login/",
    payload,
  );
  return response.data;
};

export const getMeApi = async (): Promise<ApiResponse<GetMeApiType>> => {
  const response = await api.get<ApiResponse<GetMeApiType>>("/auth/me/");
  return response.data;
};

export const updateProfileApi = async (
  payload: UpdateProfilePayload,
): Promise<ApiResponse<GetMeApiType>> => {
  const response = await api.post<ApiResponse<GetMeApiType>>(
    "/auth/profile/",
    payload,
  );
  return response.data;
};

export const logoutApi = async (): Promise<ApiResponse<null>> => {
  const response = await api.post<ApiResponse<null>>("/auth/logout/");
  return response.data;
};

export const forgotPasswordApi = async (
  email: string,
): Promise<ApiResponse<null>> => {
  const response = await api.post<ApiResponse<null>>("/auth/forgot-password/", {
    email,
  });
  return response.data;
};

export const verifyOtpApi = async ({
  email,
  otp,
}: {
  email: string;
  otp: string | number;
}): Promise<ApiResponse<VerifyOtpResponseType>> => {
  const response = await api.post<ApiResponse<VerifyOtpResponseType>>(
    "/auth/verify-otp/",
    { email, otp: Number(otp) },
  );
  return response.data;
};

export const resetPasswordApi = async ({
  token,
  new_password,
}: {
  token: string;
  new_password: string;
}): Promise<ApiResponse<null>> => {
  const response = await api.post<ApiResponse<null>>("/auth/reset-password/", {
    token,
    new_password,
  });
  return response.data;
};

export const getAdminDashboardApi = async (
  params?: DateFilterParams,
): Promise<ApiResponse<AdminDashboardType>> => {
  const response = await api.get<ApiResponse<AdminDashboardType>>(
    "/admin/dashboard/",
    { params: cleanParams(params) },
  );
  return response.data;
};

export const getAllUsersApi = async (
  params?: UserFilterParams,
): Promise<ApiResponse<AdminUsersApiType>> => {
  const response = await api.get<ApiResponse<AdminUsersApiType>>(
    "/admin/users/",
    { params: cleanParams(params) },
  );
  return response.data;
};

export const getAdminUserDetailApi = async (
  userId: number,
  params?: LeaveFilterParams,
): Promise<ApiResponse<AdminUserDetailApiType>> => {
  const response = await api.get<ApiResponse<AdminUserDetailApiType>>(
    `/admin/users/${userId}/`,
    { params: cleanParams(params) },
  );
  return response.data;
};

export const assignRoleApi = async (
  userId: number,
  role: AssignableRoleType,
): Promise<ApiResponse<AssignRoleResponseType>> => {
  const response = await api.post<ApiResponse<AssignRoleResponseType>>(
    `/admin/users/${userId}/role/`,
    { role },
  );
  return response.data;
};

export const toggleUserStatusApi = async (
  userId: number,
): Promise<ApiResponse<ToggleUserStatusResponseType>> => {
  const response = await api.post<ApiResponse<ToggleUserStatusResponseType>>(
    `/admin/users/${userId}/status/`,
  );
  return response.data;
};

export const getEmployeeLeavesApi = async (
  params?: LeaveFilterParams,
): Promise<ApiResponse<EmployeeLeavesApiType>> => {
  const response = await api.get<ApiResponse<EmployeeLeavesApiType>>(
    "/employee/leaves/",
    { params: cleanParams(params) },
  );
  return response.data;
};

export const applyLeaveApi = async (
  payload: ApplyLeavePayload,
): Promise<ApiResponse<ApplyLeaveResponseType>> => {
  const response = await api.post<ApiResponse<ApplyLeaveResponseType>>(
    "/employee/leaves/",
    payload,
  );
  return response.data;
};

export const cancelLeaveApi = async (
  leaveId: number,
): Promise<ApiResponse<CancelLeaveResponseType>> => {
  const response = await api.post<ApiResponse<CancelLeaveResponseType>>(
    `/employee/leaves/${leaveId}/cancel/`,
  );
  return response.data;
};

export const bulkCancelLeavesApi = async (
  leaveIds: number[],
): Promise<ApiResponse<BulkCancelLeavesResponseType>> => {
  const response = await api.post<ApiResponse<BulkCancelLeavesResponseType>>(
    "/employee/leaves/bulk-cancel/",
    { leave_ids: leaveIds },
  );
  return response.data;
};

export const getEmployeeDashboardApi = async (
  params?: DateFilterParams,
): Promise<ApiResponse<EmployeeDashboardType>> => {
  const response = await api.get<ApiResponse<EmployeeDashboardType>>(
    "/employee/dashboard/",
    { params: cleanParams(params) },
  );
  return response.data;
};

export const getManagerLeavesApi = async (
  params?: LeaveFilterParams,
): Promise<ApiResponse<ManagerLeavesApiType>> => {
  const response = await api.get<ApiResponse<ManagerLeavesApiType>>(
    "/manager/leaves/",
    { params: cleanParams(params) },
  );
  return response.data;
};

export const approveLeaveApi = async (
  leaveId: number,
): Promise<ApiResponse<ManagerLeaveActionResponseType>> => {
  const response = await api.post<ApiResponse<ManagerLeaveActionResponseType>>(
    `/manager/leaves/${leaveId}/approve/`,
  );
  return response.data;
};

export const rejectLeaveApi = async (
  leaveId: number,
  rejection_reason: string,
): Promise<ApiResponse<ManagerLeaveActionResponseType>> => {
  const response = await api.post<ApiResponse<ManagerLeaveActionResponseType>>(
    `/manager/leaves/${leaveId}/reject/`,
    { rejection_reason },
  );
  return response.data;
};

export const bulkApproveLeavesApi = async (
  leaveIds: number[],
): Promise<ApiResponse<BulkApproveLeavesResponseType>> => {
  const response = await api.post<ApiResponse<BulkApproveLeavesResponseType>>(
    "/manager/leaves/bulk-approve/",
    { leave_ids: leaveIds },
  );
  return response.data;
};

export const bulkRejectLeavesApi = async (
  leaveIds: number[],
  rejection_reason: string,
): Promise<ApiResponse<BulkRejectLeavesResponseType>> => {
  const response = await api.post<ApiResponse<BulkRejectLeavesResponseType>>(
    "/manager/leaves/bulk-reject/",
    { leave_ids: leaveIds, rejection_reason },
  );
  return response.data;
};

export const getManagerDashboardApi = async (
  params?: DateFilterParams,
): Promise<ApiResponse<ManagerDashboardType>> => {
  const response = await api.get<ApiResponse<ManagerDashboardType>>(
    "/manager/dashboard/",
    { params: cleanParams(params) },
  );
  return response.data;
};

export const getManagerEmployeesApi = async (
  params?: UserFilterParams,
): Promise<ApiResponse<ManagerEmployeesApiType>> => {
  const response = await api.get<ApiResponse<ManagerEmployeesApiType>>(
    "/manager/employees/",
    { params: cleanParams(params) },
  );
  return response.data;
};

export const getManagerEmployeeStatsApi = async (
  employeeId: number,
  params?: LeaveFilterParams,
): Promise<ApiResponse<ManagerEmployeeStatsApiType>> => {
  const response = await api.get<ApiResponse<ManagerEmployeeStatsApiType>>(
    `/manager/employees/${employeeId}/stats/`,
    { params: cleanParams(params) },
  );
  return response.data;
};
