"use client";

import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { usePathname } from "next/navigation";
import type { Profile } from "@/lib/types/database";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { Bell } from "lucide-react"; // Import Bell component

const pathTitles: Record<string, string> = {
  dashboard: "Dashboard",
  pigs: "Pig Registry",
  pens: "Pens",
  breeding: "Breeding",
  litters: "Litters",
  tasks: "Tasks",
  health: "Health Records",
  feeding: "Feeding",
  sales: "Sales",
  analytics: "Analytics",
  settings: "Settings",
};

interface DashboardHeaderProps {
  profile: Profile | null;
}

export function DashboardHeader({ profile }: DashboardHeaderProps) {
  const pathname = usePathname();
  const pathSegments = pathname.split("/").filter(Boolean);

  const getBreadcrumbs = () => {
    const breadcrumbs = [];
    let currentPath = "";

    for (const segment of pathSegments) {
      currentPath += `/${segment}`;
      const title = pathTitles[segment] || segment;
      breadcrumbs.push({
        title,
        href: currentPath,
      });
    }

    return breadcrumbs;
  };

  const breadcrumbs = getBreadcrumbs();

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border bg-background px-4">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-2 h-4" />
      <Breadcrumb>
        <BreadcrumbList>
          {breadcrumbs.map((crumb, index) => (
            <BreadcrumbItem key={crumb.href}>
              {index === breadcrumbs.length - 1 ? (
                <BreadcrumbPage>{crumb.title}</BreadcrumbPage>
              ) : (
                <>
                  <BreadcrumbLink href={crumb.href}>
                    {crumb.title}
                  </BreadcrumbLink>
                  <BreadcrumbSeparator />
                </>
              )}
            </BreadcrumbItem>
          ))}
        </BreadcrumbList>
      </Breadcrumb>
      <div className="ml-auto flex items-center gap-2">
        <NotificationBell />
        <div className="hidden md:flex items-center gap-2 pl-2 border-l border-border">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
            {profile?.full_name?.charAt(0).toUpperCase() || "U"}
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-medium">
              {profile?.full_name || "User"}
            </span>
            <span className="text-xs text-muted-foreground capitalize">
              {profile?.role || "User"}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
