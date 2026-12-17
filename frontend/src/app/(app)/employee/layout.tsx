"use client";

import { PanelFooter } from "@/components/PanelFooter";
import { PanelHeader } from "@/components/PanelHeader";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { EmployeeSidebar } from "@/components/sidebars/EmployeeSidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { ROLE } from "@/types/constrains";

export default function EmployeeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute allowedRoles={[ROLE.EMPLOYEE]}>
      <SidebarProvider>
        <EmployeeSidebar />
        <SidebarInset>
          <PanelHeader panelTitle="Employee" panelHref="/employee" />
          <div className="flex-1 p-6">{children}</div>
          <PanelFooter />
        </SidebarInset>
      </SidebarProvider>
    </ProtectedRoute>
  );
}
