import axios from "axios";
import { toast } from "sonner";
import {
  AdminUsersApiType,
  ApiErrorResponse,
  ApiResponse,
  ApplyLeavePayload,
  ApplyLeaveResponseType,
  AssignableRoleType,
  AssignRoleResponseType,
  CancelLeaveResponseType,
  EmployeeDashboardType,
  EmployeeLeavesApiType,
  GetMeApiType,
  LoginApiResponseType,
  LoginPayload,
  ManagerDashboardType,
  ManagerEmployeesApiType,
  ManagerEmployeeStatsApiType,
  ManagerLeaveActionResponseType,
  ManagerLeavesApiType,
  PaginationParams,
  RegisterApiResponseType,
  RegisterPayload,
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

// Auth APIs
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

// Admin APIs
export const getAllUsersApi = async (
  params?: PaginationParams & { role?: string },
): Promise<ApiResponse<AdminUsersApiType>> => {
  const response = await api.get<ApiResponse<AdminUsersApiType>>(
    "/admin/users/",
    { params },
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

// Employee APIs
export const getEmployeeLeavesApi = async (
  params?: PaginationParams & { status?: string },
): Promise<ApiResponse<EmployeeLeavesApiType>> => {
  const response = await api.get<ApiResponse<EmployeeLeavesApiType>>(
    "/employee/leaves/",
    { params },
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

export const getEmployeeDashboardApi = async (): Promise<
  ApiResponse<EmployeeDashboardType>
> => {
  const response = await api.get<ApiResponse<EmployeeDashboardType>>(
    "/employee/dashboard/",
  );
  return response.data;
};

// Manager APIs
export const getManagerLeavesApi = async (
  params?: PaginationParams & { status?: string },
): Promise<ApiResponse<ManagerLeavesApiType>> => {
  const response = await api.get<ApiResponse<ManagerLeavesApiType>>(
    "/manager/leaves/",
    { params },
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

export const getManagerDashboardApi = async (): Promise<
  ApiResponse<ManagerDashboardType>
> => {
  const response = await api.get<ApiResponse<ManagerDashboardType>>(
    "/manager/dashboard/",
  );
  return response.data;
};

export const getManagerEmployeesApi = async (
  params?: PaginationParams,
): Promise<ApiResponse<ManagerEmployeesApiType>> => {
  const response = await api.get<ApiResponse<ManagerEmployeesApiType>>(
    "/manager/employees/",
    { params },
  );
  return response.data;
};

export const getManagerEmployeeStatsApi = async (
  employeeId: number,
  params?: PaginationParams,
): Promise<ApiResponse<ManagerEmployeeStatsApiType>> => {
  const response = await api.get<ApiResponse<ManagerEmployeeStatsApiType>>(
    `/manager/employees/${employeeId}/stats/`,
    { params },
  );
  return response.data;
};
