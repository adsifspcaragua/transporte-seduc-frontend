"use client";

import { useRouter } from "next/navigation";
import { useAuthStore } from "@/contexts/auth-store";
import { authService } from "@/services/api/modules/auth";
import {
  isStudentAccount,
  loginPath,
} from "@/services/navigation/account-navigation";
import { lembrarConta } from "@/services/offline-session";
import type { LoginRequest } from "@/types/auth";

export function useAuth() {
  const router = useRouter();

  const user = useAuthStore((state) => state.user);
  const status = useAuthStore((state) => state.status);
  const setUser = useAuthStore((state) => state.setUser);
  const clearAuth = useAuthStore((state) => state.clearAuth);

  async function loadAuthenticatedUser() {
    const authenticatedUser = await authService.me();
    if (authenticatedUser.portal === null) {
      throw new Error("A conta perdeu a autorização para o portal.");
    }
    lembrarConta(authenticatedUser);
    setUser(authenticatedUser);
  }

  async function signIn(credentials: LoginRequest) {
    const result = await authService.login(credentials);
    if (result.mfa_requerido) return result;
    await loadAuthenticatedUser();
    return null;
  }

  async function verifySignIn(challengeId: string, code: string) {
    await authService.verifyMfa(challengeId, code);
    await loadAuthenticatedUser();
  }

  async function signOut() {
    try {
      await authService.logout();
    } finally {
      clearAuth();
      router.replace(
        loginPath(isStudentAccount(user) ? "estudante" : "administrativo"),
      );
    }
  }

  return {
    user,
    isAuthenticated: status === "authenticated",
    signIn,
    verifySignIn,
    signOut,
  };
}
