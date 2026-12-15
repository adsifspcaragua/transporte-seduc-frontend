import type { AuthPortal, AuthUser } from "@/types/auth";

export const PENDING_PRESENCE_QR_KEY = "unibus:presenca:qr-pendente";

type Account = Pick<AuthUser, "roles" | "portal"> & {
  permissions?: string[];
};

const studentDestinations = [
  "/portal-estudante",
  "/portal-estudante/transporte",
  "/portal-estudante/frequencia",
  "/portal-estudante/dispositivo",
  "/portal-estudante/conta",
  "/portal-estudante/presenca",
];

export function isStudentAccount(user: Account | null) {
  if (user?.portal !== undefined) return user.portal === "estudante";

  // Formato de contas lembradas para uso offline antes da inclusão de portal em /me.
  return Boolean(
    user?.roles.includes("estudante") &&
      !user.roles.some((role) =>
        ["admin", "gestor", "operador", "motorista"].includes(role),
      ) &&
      !user.permissions?.some(
        (permission) => permission !== "presencas.registrar",
      ),
  );
}

export function loginPath(portal?: AuthPortal | null) {
  return portal === "estudante" ? "/area-estudante" : "/login";
}

export function recoveryPath(portal?: AuthPortal | null) {
  return portal ? `/recuperar-senha?portal=${portal}` : "/recuperar-senha";
}

export function readAuthPortal(value: unknown): AuthPortal | null {
  return value === "estudante" || value === "administrativo" ? value : null;
}

export function studentLoginPath(destination: string) {
  const login = loginPath("estudante");
  return destination !== "/portal-estudante" &&
    studentDestinations.includes(destination)
    ? `${login}?destino=${encodeURIComponent(destination)}`
    : login;
}

export function accountHome(
  user: Account | null,
  pendingQr = false,
  destination?: string | null,
) {
  if (isStudentAccount(user)) {
    if (pendingQr) return "/portal-estudante/presenca";
    if (destination && studentDestinations.includes(destination)) {
      return destination;
    }
    return "/portal-estudante";
  }
  return "/";
}

export function isPortalPath(pathname: string) {
  return (
    pathname === "/portal-estudante" ||
    pathname.startsWith("/portal-estudante/") ||
    pathname === "/presenca/scan"
  );
}
