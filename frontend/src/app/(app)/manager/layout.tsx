"use client";

import { PanelFooter } from "@/components/PanelFooter";
import { PanelHeader } from "@/components/PanelHeader";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { ManagerSidebar } from "@/components/sidebars/ManagerSidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { ROLE } from "@/types/constrains";

export default function ManagerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute allowedRoles={[ROLE.MANAGER]}>
      <SidebarProvider>
        <ManagerSidebar />
        <SidebarInset>
          <PanelHeader panelTitle="Manager" panelHref="/manager" />
          <div className="flex-1 p-6">{children}</div>
          <PanelFooter />
        </SidebarInset>
      </SidebarProvider>
    </ProtectedRoute>
  );
}
