"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

export const QueryProvider = ({ children }: { children: React.ReactNode }) => {
  const [queryClient] = useState(() => 
    new QueryClient({
      defaultOptions: {
        queries: {
          // Disable all refetching since Oura data only updates once per day
          refetchOnWindowFocus: false,
          refetchOnMount: false,
          refetchOnReconnect: false,
          refetchIntervalInBackground: false,
          refetchInterval: false,
          // Cache for 24 hours since data updates daily
          staleTime: 24 * 60 * 60 * 1000, // 24 hours
          gcTime: 24 * 60 * 60 * 1000, // 24 hours
        },
      },
    })
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
};