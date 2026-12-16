"use client";

import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect } from "react";
import { AppLoadingScreen } from "@/components/loading";
import { useAuthStore } from "@/contexts/auth-store";
import { authService } from "@/services/api/modules/auth";
import {
  accountHome,
  isPortalPath,
  isStudentAccount,
  loginPath,
  PENDING_PRESENCE_QR_KEY,
  studentLoginPath,
} from "@/services/navigation/account-navigation";
import {
  contaLembrada,
  lembrarConta,
  semConexao,
} from "@/services/offline-session";

const loginRoutes = ["/login", "/area-estudante"];
const publicRoutes = [
  "/recuperar-senha",
  "/redefinir-senha",
  "/reset-password",
  "/area-aluno",
  "/recadastro",
  "/registro",
  // Transparencia da lista de espera: aberta a qualquer pessoa.
  "/classificacao",
];

type AuthProviderProps = {
  children: ReactNode;
};

export default function AuthProvider({ children }: AuthProviderProps) {
  const pathname = usePathname();
  const router = useRouter();

  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const setUser = useAuthStore((state) => state.setUser);

  const isPublicRoute = publicRoutes.includes(pathname);
  const isLoginRoute = loginRoutes.includes(pathname);
  const isStudentRoute = isPortalPath(pathname);
  const isProtectedRoute = !isPublicRoute && !isLoginRoute;
  const wrongPortal =
    status === "authenticated" &&
    isProtectedRoute &&
    isStudentAccount(user) !== isStudentRoute;

  useEffect(() => {
    if (status !== "unknown" || isPublicRoute) return;

    let isActive = true;

    async function restoreSession() {
      try {
        const me = await authService.me();

        if (!isActive) return;

        if (me.portal === null) {
          clearAuth();
          return;
        }

        lembrarConta(me);
        setUser(me);
      } catch (error) {
        if (!isActive) return;

        // Sem internet, o estudante que já entrou neste aparelho continua no
        // portal: dá para ler o QR e guardar a presença para enviar depois.
        const lembrada = semConexao(error) ? contaLembrada() : null;

        if (lembrada) {
          setUser(lembrada);
          return;
        }

        clearAuth();
      }
    }

    void restoreSession();

    return () => {
      isActive = false;
    };
  }, [status, isPublicRoute, setUser, clearAuth]);

  useEffect(() => {
    if (status === "unknown") return;

    if (isProtectedRoute && status === "guest") {
      if (pathname === "/presenca/scan") {
        const token = new URL(window.location.href).searchParams.get("t");
        if (token && /^[A-Za-z0-9_-]{20,128}$/.test(token)) {
          window.sessionStorage.setItem(PENDING_PRESENCE_QR_KEY, token);
          window.history.replaceState(window.history.state, "", pathname);
        }
      }
      router.replace(isStudentRoute ? studentLoginPath(pathname) : loginPath());
      return;
    }

    if (isLoginRoute && status === "authenticated") {
      const destination =
        pathname === "/area-estudante"
          ? new URL(window.location.href).searchParams.get("destino")
          : null;
      router.replace(
        accountHome(
          user,
          Boolean(window.sessionStorage.getItem(PENDING_PRESENCE_QR_KEY)),
          destination,
        ),
      );
    } else if (wrongPortal) {
      router.replace(accountHome(user));
    }
  }, [
    status,
    user,
    pathname,
    isLoginRoute,
    isProtectedRoute,
    isStudentRoute,
    wrongPortal,
    router,
  ]);

  if (
    (!isPublicRoute && status === "unknown") ||
    (isProtectedRoute && status === "guest") ||
    (isLoginRoute && status === "authenticated") ||
    wrongPortal
  ) {
    return <AppLoadingScreen />;
  }

  return children;
}
