import { QueryClient } from "@tanstack/react-query";

// =============================================================================
// Constants
// =============================================================================

const STALE_TIME = 30 * 1000; // 30s — ma'lumot yangi hisoblanadi
const GC_TIME = 10 * 60 * 1000; // 10 min — cache da saqlanadi
const RETRY_DELAY = 1000; // 1s oraliq retry lar orasida

// =============================================================================
// Query Client
// =============================================================================

/**
 * Global Query Client.
 *
 * - queries: staleTime, gcTime, refetch, retry (401/403/404 da retry yo‘q)
 * - mutations: retry yo‘q
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: STALE_TIME,
      gcTime: GC_TIME,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      refetchOnMount: true,
      retry: (failureCount: number, error: unknown) => {
        const err = error as { response?: { status?: number }; isAuthError?: boolean; message?: string; code?: string };
        if (err?.response?.status === 401) return false;
        if (err?.isAuthError) return false;
        if (err?.response?.status === 403) return false;
        if (err?.response?.status === 404) return false;
        if (err?.message?.includes("Network") || err?.code === "ERR_NETWORK") {
          return failureCount < 1;
        }
        if (Number(err?.response?.status) >= 500) return failureCount < 1;
        return false;
      },
      retryDelay: RETRY_DELAY,
      throwOnError: false,
    },
    mutations: {
      retry: false,
      throwOnError: false,
    },
  },
});
