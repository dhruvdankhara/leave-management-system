"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { getRoleHomePath } from "@/components/providers/AuthProvider";
import { useAppSelector } from "@/store/hooks";

export default function Home() {
  const router = useRouter();
  const { user, isLoading } = useAppSelector((state) => state.auth);

  useEffect(() => {
    if (!isLoading && user) {
      router.replace(getRoleHomePath(user.role));
    }
  }, [user, isLoading, router]);

  return (
    <div className="flex min-h-screen items-center justify-center gap-2 text-sm">
      <Loader2 className="animate-spin" />
      <span>Redirecting to your dashboard...</span>
    </div>
  );
}
