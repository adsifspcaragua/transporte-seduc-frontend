import axios from "axios";
import { API_ENDPOINTS } from "@/services/api/endpoints";
import { env } from "@/services/api/env";
import { setupInterceptors } from "@/services/api/interceptors";
import { invalidatePendingRequests } from "@/services/api/pending-request";
import {
  getQuerySessionVersion,
  invalidateQueries,
} from "@/services/api/query-cache";
import { mutationQueryTags } from "@/services/api/query-invalidation";

function getBackendBaseURL() {
  if (!env.apiUrl) return "";

  try {
    return new URL("/", env.apiUrl).toString();
  } catch {
    console.warn("NEXT_PUBLIC_API_URL é inválida.");
    return "";
  }
}

export const api = axios.create({
  baseURL: env.apiUrl,
  withCredentials: true,
  withXSRFToken: true,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

export const publicApi = axios.create({
  baseURL: env.apiUrl,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

const csrfClient = axios.create({
  baseURL: getBackendBaseURL(),
  withCredentials: true,
  withXSRFToken: true,
  headers: {
    Accept: "application/json",
  },
});

const publicRequestSessions = new WeakMap<object, number>();
publicApi.interceptors.request.use((config) => {
  publicRequestSessions.set(config, getQuerySessionVersion());
  if (config.method && config.method !== "get") invalidatePendingRequests();
  return config;
});
publicApi.interceptors.response.use((response) => {
  if (
    response.config.method &&
    response.config.method !== "get" &&
    publicRequestSessions.get(response.config) === getQuerySessionVersion()
  ) {
    invalidatePendingRequests();
    const tags = mutationQueryTags(response.config.url);
    if (!tags || tags.length > 0) invalidateQueries(tags);
  }
  return response;
});

setupInterceptors(api, {
  refreshCsrfCookie: () => csrfClient.get(API_ENDPOINTS.AUTH.CSRF_COOKIE),
});

export { csrfClient };
