import type {
  AxiosError,
  AxiosInstance,
  InternalAxiosRequestConfig,
} from "axios";

import { useAuthStore } from "@/contexts/auth-store";
import { invalidatePendingRequests } from "@/services/api/pending-request";
import {
  getQuerySessionVersion,
  invalidateQueries,
} from "@/services/api/query-cache";
import { mutationQueryTags } from "@/services/api/query-invalidation";

type RetryableRequestConfig = InternalAxiosRequestConfig & {
  _retryAfterCsrfRefresh?: boolean;
  _querySessionVersion?: number;
};

type SetupInterceptorsOptions = {
  refreshCsrfCookie: () => Promise<unknown>;
};

function isCsrfCookieRequest(url?: string) {
  return url?.includes("/sanctum/csrf-cookie") ?? false;
}

export function setupInterceptors(
  api: AxiosInstance,
  { refreshCsrfCookie }: SetupInterceptorsOptions,
) {
  api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    (config as RetryableRequestConfig)._querySessionVersion ??=
      getQuerySessionVersion();
    if (config.method && config.method !== "get") invalidatePendingRequests();
    config.headers.Accept = "application/json";

    return config;
  });

  api.interceptors.response.use(
    (response) => {
      if (
        response.config.method &&
        response.config.method !== "get" &&
        (response.config as RetryableRequestConfig)._querySessionVersion ===
          getQuerySessionVersion()
      ) {
        invalidatePendingRequests();
        const tags = mutationQueryTags(response.config.url);
        if (!tags || tags.length > 0) invalidateQueries(tags);
      }
      return response;
    },
    async (error: AxiosError) => {
      const status = error.response?.status;
      const originalRequest = error.config as
        | RetryableRequestConfig
        | undefined;

      // Uma resposta da conta anterior não encerra nem renova a sessão atual.
      if (
        originalRequest &&
        originalRequest._querySessionVersion !== getQuerySessionVersion()
      )
        return Promise.reject(error);

      if (
        status === 419 &&
        originalRequest &&
        !originalRequest._retryAfterCsrfRefresh &&
        !isCsrfCookieRequest(originalRequest.url)
      ) {
        originalRequest._retryAfterCsrfRefresh = true;
        await refreshCsrfCookie();
        if (originalRequest._querySessionVersion !== getQuerySessionVersion())
          return Promise.reject(error);
        return api(originalRequest);
      }

      if (error.response?.status === 401) {
        useAuthStore.getState().clearAuth();
      }

      return Promise.reject(error);
    },
  );
}
