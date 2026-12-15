import { isAxiosError } from "axios";
import { useAuthStore } from "@/contexts/auth-store";
import { getQuerySessionVersion } from "@/services/api/query-cache";
import { lembrarConta } from "@/services/offline-session";
import type { AuthUser } from "@/types/auth";

export function getProfileError(error: unknown, fallback: string) {
  const data = isAxiosError<{
    message?: string;
    errors?: Record<string, string[]>;
  }>(error)
    ? error.response?.data
    : undefined;
  return {
    message: data?.message ?? fallback,
    fields: Object.fromEntries(
      Object.entries(data?.errors ?? {}).map(([field, messages]) => [
        field,
        messages[0],
      ]),
    ),
  };
}

export async function saveProfile(request: () => Promise<AuthUser>) {
  const version = getQuerySessionVersion();
  const updated = await request();
  const auth = useAuthStore.getState();
  if (auth.user?.id !== updated.id || getQuerySessionVersion() !== version)
    return false;
  auth.setUser(updated);
  lembrarConta(updated);
  return true;
}
