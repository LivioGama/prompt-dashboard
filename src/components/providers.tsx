"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/client/query-client";
import { OverlayScrollbar } from "./overlay-scrollbar";

export const Providers = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={queryClient}>
    {children}
    <OverlayScrollbar />
  </QueryClientProvider>
);
