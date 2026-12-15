"use client";

import { useEffect } from "react";
import { useAppDispatch } from "@/store/hooks";
import { setAuth, setLoading, clearAuth } from "@/store/slices/authSlice";
import { getMeApi } from "@/lib/api/client";
import { ROLE } from "@/types/constrains";
import { usePathname, useRouter } from "next/navigation";

export function getRoleHomePath(role: string): string {
  if (role === ROLE.ADMIN) return "/admin";
  if (role === ROLE.MANAGER) return "/manager";
  return "/employee";
}

const AUTH_PATHS = ["/login", "/register", "/forgot-password"];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const initAuth = async () => {
      try {
        dispatch(setLoading(true));
        const result = await getMeApi();

        if (result.success && result.data) {
          dispatch(
            setAuth({
              user: result.data.user,
            }),
          );
          if (pathname === "/" || AUTH_PATHS.includes(pathname)) {
            router.replace(getRoleHomePath(result.data.user.role));
          }
        } else {
          dispatch(clearAuth());
        }
      } catch {
        dispatch(clearAuth());
      } finally {
        dispatch(setLoading(false));
      }
    };

    initAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  return <>{children}</>;
}
