"use client";

import { Navbar } from "@/components/navbar";

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="flex flex-1 flex-col">
        <div className="p-6 scrollbar-linear">{children}</div>
      </main>
    </div>
  );
}
