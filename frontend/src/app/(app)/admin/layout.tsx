"use client";

import { PanelFooter } from "@/components/PanelFooter";
import { PanelHeader } from "@/components/PanelHeader";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AdminSidebar } from "@/components/sidebars/AdminSidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { ROLE } from "@/types/constrains";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute allowedRoles={[ROLE.ADMIN]}>
      <SidebarProvider>
        <AdminSidebar />
        <SidebarInset>
          <PanelHeader panelTitle="Admin" panelHref="/admin" />
          <div className="flex-1 p-6">{children}</div>
          <PanelFooter />
        </SidebarInset>
      </SidebarProvider>
    </ProtectedRoute>
  );
}
