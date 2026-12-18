"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck2Icon,
  LayoutDashboardIcon,
  UserRoundIcon,
  UsersIcon,
} from "lucide-react";
import { NavUser } from "@/components/nav-user";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar";

const navItems = [
  {
    title: "Dashboard",
    href: "/manager",
    icon: LayoutDashboardIcon,
    exact: true,
  },
  {
    title: "Leave Requests",
    href: "/manager/leaves",
    icon: CalendarCheck2Icon,
    exact: false,
  },
  {
    title: "Employees",
    href: "/manager/employees",
    icon: UsersIcon,
    exact: false,
  },
  {
    title: "Profile",
    href: "/manager/profile",
    icon: UserRoundIcon,
    exact: true,
  },
];

export function ManagerSidebar(props: React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname();

  return (
    <Sidebar variant="inset" collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="/manager">
                <div className="grid flex-1 text-left text-sm">
                  <span className="truncate font-semibold">Leave Manager</span>
                  <span className="truncate text-xs">Manager Panel</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarSeparator />

      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            {navItems.map((item) => {
              const isActive = item.exact
                ? pathname === item.href
                : pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive}
                    tooltip={item.title}
                  >
                    <Link href={item.href}>
                      <Icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarSeparator />

      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
}
