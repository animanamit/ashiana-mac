"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import {
  SourceCodeIcon,
  GraduationScrollIcon,
  Home01Icon,
  Moon01Icon,
  NotebookIcon,
  Target01Icon,
  MapsIcon,
  Logout01Icon,
} from "hugeicons-react";
import { authClient } from "@/lib/auth-client";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

const navItems = [
  {
    title: "Dashboard",
    href: "/",
    icon: Home01Icon,
    page: "dashboard",
  },
  {
    title: "LeetCode",
    href: "/leetcode",
    icon: SourceCodeIcon,
    page: "leetcode",
  },
  {
    title: "Review Queue",
    href: "/review-queue",
    icon: Target01Icon,
    page: "review-queue",
  },
  {
    title: "Study Plans",
    href: "/leetcode/study-plans",
    icon: MapsIcon,
    page: "study-plans",
  },
  {
    title: "Learnings",
    href: "/leetcode/learnings",
    icon: NotebookIcon,
    page: "learnings",
  },
  {
    title: "Courses",
    href: "/courses",
    icon: GraduationScrollIcon,
    page: "courses",
  },
  {
    title: "Sleep",
    href: "/sleep",
    icon: Moon01Icon,
    page: "sleep",
  },
];

const pageConfig: Record<string, { page: string }> = {
  "/": { page: "dashboard" },
  "/leetcode": { page: "leetcode" },
  "/leetcode/study-plans": { page: "study-plans" },
  "/leetcode/learnings": { page: "learnings" },
  "/review-queue": { page: "review-queue" },
  "/courses": { page: "courses" },
  "/sleep": { page: "sleep" },
};

export function Navbar() {
  const pathname = usePathname();
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);
  const currentUser = useQuery(api.auth.getCurrentUser);

  // Determine current page for active state
  let currentConfig = pageConfig[pathname];
  if (!currentConfig && pathname.startsWith("/leetcode/study-plans/")) {
    currentConfig = { page: "study-plans" };
  } else if (!currentConfig) {
    currentConfig = pageConfig["/"];
  }
  const currentPage = currentConfig.page;

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await authClient.signOut();
      window.location.reload();
    } catch (error) {
      console.error("Logout error:", error);
      setIsLoggingOut(false);
    }
  };

  // Get user initials for avatar fallback
  const getInitials = (name: string | undefined | null) => {
    if (!name) return "U";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <TooltipProvider>
      <nav className="sticky top-0 z-50 h-10 border-b border-border/60 bg-background/80 backdrop-blur-md">
        <div className="flex h-full items-center justify-between px-3">
          {/* Left side: Branding + Navigation */}
          <div className="flex items-center gap-8">
            {/* Branding */}
            <div className="flex items-center gap-1.5">
              <div className="flex h-6 w-6 items-center justify-center rounded bg-[hsl(193_65%_42%)] text-white">
                <span className="text-xs font-semibold">A</span>
              </div>
              <div className="flex flex-col text-xs leading-tight">
                <span className="font-medium tracking-tight">Ashiana</span>
                <span className="text-[10px] text-muted-foreground font-mono tracking-wider uppercase">Hub</span>
              </div>
            </div>

            {/* Navigation icons */}
            <div className="flex items-center gap-0.5">
              {navItems.map((item) => {
                const isActive = currentPage === item.page;
                return (
                  <Tooltip key={item.href}>
                    <TooltipTrigger asChild>
                      <Link
                        href={item.href}
                        prefetch={true}
                        className={cn(
                          "flex h-7 w-7 items-center justify-center rounded-md transition-colors duration-150",
                          isActive
                            ? "bg-secondary text-foreground"
                            : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                        )}
                      >
                        <item.icon className="h-4 w-4" />
                      </Link>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">
                      {item.title}
                    </TooltipContent>
                  </Tooltip>
                );
              })}
            </div>
          </div>

          {/* Right side: User avatar + Logout */}
          <div className="flex items-center gap-2">
            {/* User Avatar */}
            {currentUser && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Avatar className="h-6 w-6">
                    <AvatarImage
                      src={currentUser.image || undefined}
                      alt={currentUser.name || "User"}
                    />
                    <AvatarFallback className="text-[10px]">
                      {getInitials(currentUser.name)}
                    </AvatarFallback>
                  </Avatar>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  {currentUser.name || currentUser.email}
                </TooltipContent>
              </Tooltip>
            )}

            {/* Logout */}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground disabled:opacity-50"
                >
                  <Logout01Icon className="h-4 w-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                {isLoggingOut ? "Logging out..." : "Log out"}
              </TooltipContent>
            </Tooltip>
          </div>
        </div>
      </nav>
    </TooltipProvider>
  );
}
