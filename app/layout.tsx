import "./globals.css";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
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
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="antialiased">
        <ConvexClientProvider>
          <QueryProvider>
            <NuqsAdapter>
              <TimezoneProvider>
                <AuthenticatedLayout>{children}</AuthenticatedLayout>
                <Toaster
                  position="bottom-right"
                  theme="dark"
                  toastOptions={{
                    style: {
                      background: "hsl(222 16% 10%)",
                      border: "1px solid hsl(222 16% 17%)",
                      color: "hsl(210 15% 90%)",
                    },
                  }}
                />
                <SpeedInsights />
              </TimezoneProvider>
            </NuqsAdapter>
          </QueryProvider>
        </ConvexClientProvider>
      </body>
    </html>
  );
}
