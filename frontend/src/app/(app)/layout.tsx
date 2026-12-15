"use client";

import { AppHeader } from "@/components/AppHeader";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen w-full flex-col">
      <AppHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 py-6 px-6">
        {children}
      </main>
    </div>
  );
}
