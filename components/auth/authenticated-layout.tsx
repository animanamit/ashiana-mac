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
      <main className="flex min-h-screen flex-col items-center justify-center p-24">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center">
            <h1 className="text-4xl font-bold">Welcome to Ashiana</h1>
            <p className="mt-2 text-muted-foreground">Sign in to continue</p>
          </div>
          <GoogleSignInButton />
        </div>
      </main>
    );
  }

  // User is authenticated - show WITH sidebar
  return <DashboardLayout>{children}</DashboardLayout>;
}
