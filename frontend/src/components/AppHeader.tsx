"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage, logoutApi } from "@/lib/api/client";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { clearAuth } from "@/store/slices/authSlice";

export function AppHeader() {
  const { user } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await logoutApi();
      dispatch(clearAuth());
      toast.success("Logged out");
      router.replace("/login");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to logout."));
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div>
      <div className="mx-auto border-border border-2 rounded-full mt-5 flex h-14 max-w-6xl items-center justify-between px-4">
        <div className="flex items-center gap-3">
          <span className="text-xl font-bold ">Leave Management</span>
          {user && <Badge variant="outline">{user.role.toUpperCase()}</Badge>}
        </div>

        {user && (
          <div className="flex items-center gap-3">
            <div className="text-right block">
              <p className="text-sm font-semibold ">{user.name}</p>
              <p className="mt-0.5 text-xs">{user.email}</p>
            </div>
            <Button
              variant="destructive"
              size="lg"
              onClick={handleLogout}
              disabled={isLoggingOut}
            >
              <span>{isLoggingOut ? "Signing out..." : "Sign out"}</span>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
