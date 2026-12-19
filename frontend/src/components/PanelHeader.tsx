"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment } from "react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";

const SEGMENT_LABELS: Record<string, string> = {
  admin: "Dashboard",
  manager: "Dashboard",
  employee: "Dashboard",
  users: "Users",
  leaves: "Leaves",
  employees: "Employees",
  apply: "Apply Leave",
  profile: "Profile",
};

function getSegmentLabel(segment: string, previousSegment?: string) {
  if (SEGMENT_LABELS[segment]) return SEGMENT_LABELS[segment];
  if (/^\d+$/.test(segment)) {
    if (previousSegment === "employees") return "Employee Details";
    if (previousSegment === "users") return "User Details";
    return "Details";
  }
  return segment.charAt(0).toUpperCase() + segment.slice(1);
}

export function PanelHeader({
  panelTitle,
  panelHref,
}: {
  panelTitle: string;
  panelHref: string;
}) {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);
  const subSegments = segments.slice(1);

  return (
    <header className="bg-background flex h-14 shrink-0 items-center justify-between gap-2 rounded-full border-b px-4">
      <div className="flex items-center gap-2">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mr-2 data-vertical:h-4 data-vertical:self-auto"
        />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              {subSegments.length === 0 ? (
                <BreadcrumbPage>{panelTitle}</BreadcrumbPage>
              ) : (
                <BreadcrumbLink asChild>
                  <Link href={panelHref}>{panelTitle}</Link>
                </BreadcrumbLink>
              )}
            </BreadcrumbItem>
            {subSegments.length === 0 ? (
              <>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>Dashboard</BreadcrumbPage>
                </BreadcrumbItem>
              </>
            ) : (
              subSegments.map((segment, index) => {
                const isLast = index === subSegments.length - 1;
                const href = `/${segments.slice(0, index + 2).join("/")}`;
                const label = getSegmentLabel(segment, subSegments[index - 1]);

                return (
                  <Fragment key={href}>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      {isLast ? (
                        <BreadcrumbPage>{label}</BreadcrumbPage>
                      ) : (
                        <BreadcrumbLink asChild>
                          <Link href={href}>{label}</Link>
                        </BreadcrumbLink>
                      )}
                    </BreadcrumbItem>
                  </Fragment>
                );
              })
            )}
          </BreadcrumbList>
        </Breadcrumb>
      </div>
    </header>
  );
}
