"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppDispatch } from "@/store/hooks";
import { setAuth, setLoading, clearAuth } from "@/store/slices/authSlice";
import { setConstraints } from "@/store/slices/constraintsSlice";
import { getConstraintsApi, getMeApi } from "@/lib/api/client";
import { ROLE } from "@/types/constrains";

export function getRoleHomePath(role: string): string {
  if (role === ROLE.ADMIN) return "/admin";
  if (role === ROLE.MANAGER) return "/manager";
  return "/employee";
}

const AUTH_PATHS = ["/login", "/register", "/forgot-password"];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const router = useRouter();

  useEffect(() => {
    const initApp = async () => {
      dispatch(setLoading(true));

      const [constraintsResult, meResult] = await Promise.allSettled([
        getConstraintsApi(),
        getMeApi(),
      ]);

      if (
        constraintsResult.status === "fulfilled" &&
        constraintsResult.value.success
      ) {
        dispatch(setConstraints(constraintsResult.value.data));
      }

      if (meResult.status === "fulfilled" && meResult.value.success) {
        dispatch(setAuth({ user: meResult.value.data.user }));
        const currentPath = window.location.pathname;
        if (currentPath === "/" || AUTH_PATHS.includes(currentPath)) {
          router.replace(getRoleHomePath(meResult.value.data.user.role));
        }
      } else {
        dispatch(clearAuth());
      }

      dispatch(setLoading(false));
    };

    initApp();
  }, [dispatch, router]);

  return <>{children}</>;
}
