import type { Estudante, UpdateEstudantePayload } from "@/types/estudante";
import type { SystemUser } from "@/types/user";

export function buildStudentAccountPayload(
  value: string,
  previousUserId: number | null,
  canAssociate: boolean,
): Pick<UpdateEstudantePayload, "user_id"> {
  if (!canAssociate) return {};
  const userId = value === "" ? null : Number(value);
  if (userId !== null && (!Number.isSafeInteger(userId) || userId <= 0)) {
    return {};
  }
  return userId === previousUserId ? {} : { user_id: userId };
}

export type PortalAccessState =
  | "com-acesso"
  | "inativo"
  | "sem-email"
  | "pode-criar"
  | "sem-permissao";

// Mesmas condicoes que o backend confere antes de criar a conta: assim o botao
// so aparece quando a criacao pode dar certo.
export function getPortalAccessState(
  student: Pick<Estudante, "email" | "situacao" | "user_id">,
  canCreate: boolean,
): PortalAccessState {
  if (student.user_id) return "com-acesso";
  if (student.situacao !== "Ativo") return "inativo";
  if (!student.email?.trim()) return "sem-email";
  return canCreate ? "pode-criar" : "sem-permissao";
}

export function getPortalAccessCreatedMessage(
  email: string | null,
  inviteSent: boolean,
) {
  return inviteSent
    ? `Acesso criado. O link para definir a senha foi enviado para ${email}.`
    : 'Acesso criado, mas o e-mail com o link não saiu. Peça ao estudante para usar "Esqueci minha senha" na entrada do Portal do Estudante.';
}

export function getStudentAccountOptions(
  users: SystemUser[],
  currentUserId: number | null,
) {
  const options = users
    .filter((user) => user.ativo && user.roles.includes("estudante"))
    .map((user) => ({
      value: String(user.id),
      label: `${user.name} — ${user.email}`,
      disabled: false,
    }));

  if (
    currentUserId &&
    !options.some((option) => option.value === String(currentUserId))
  ) {
    const current = users.find((user) => user.id === currentUserId);
    options.push({
      value: String(currentUserId),
      label: current
        ? `${current.name} — vínculo atual (conta inativa ou sem papel estudante)`
        : `Conta #${currentUserId} — vínculo atual indisponível`,
      disabled: true,
    });
  }
  return options;
}
