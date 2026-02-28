import "./globals.css";
import { QueryProvider } from "@/components/query-provider";
import { ConvexClientProvider } from "@/components/convex-provider";
import { TimezoneProvider } from "@/lib/timezone-context";
import { Toaster } from "sonner";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { AuthenticatedLayout } from "@/components/auth/authenticated-layout";
import { SpeedInsights } from "@vercel/speed-insights/next";

export const metadata = {
  title: "Ashiana",
  description: "A hub for all things",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">
        <ConvexClientProvider>
          <QueryProvider>
            <NuqsAdapter>
              <TimezoneProvider>
                <AuthenticatedLayout>{children}</AuthenticatedLayout>
                <Toaster position="bottom-right" />
                <SpeedInsights />
              </TimezoneProvider>
            </NuqsAdapter>
          </QueryProvider>
        </ConvexClientProvider>
      </body>
    </html>
  );
}
