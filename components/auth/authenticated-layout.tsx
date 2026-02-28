"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { GoogleSignInButton } from "@/components/auth/google-signin-button";
import { DashboardLayout } from "@/components/dashboard-layout";
import { ReactNode } from "react";

export function AuthenticatedLayout({ children }: { children: ReactNode }) {
  const currentUser = useQuery(api.auth.getCurrentUser);

  // Show loading state while checking auth
  if (currentUser === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  // User is not authenticated - show login page WITHOUT sidebar
  if (!currentUser) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-24 bg-background">
        <div className="w-full max-w-sm space-y-8">
          <div className="text-center space-y-3">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-[hsl(193_65%_42%)] text-white">
              <span className="text-lg font-semibold">A</span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight">Welcome to Ashiana</h1>
            <p className="text-sm text-muted-foreground">Sign in to continue</p>
          </div>
          <GoogleSignInButton />
        </div>
      </main>
    );
  }

  // User is authenticated - show WITH sidebar
  return <DashboardLayout>{children}</DashboardLayout>;
}
