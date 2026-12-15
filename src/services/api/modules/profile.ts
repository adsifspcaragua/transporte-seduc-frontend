import { api } from "@/services/api/client";
import { API_ENDPOINTS } from "@/services/api/endpoints";
import type { AuthUser } from "@/types/auth";

export type ProfileChanges = Partial<
  Record<
    | "name"
    | "cpf"
    | "data_nascimento"
    | "email"
    | "telefone"
    | "endereco"
    | "matricula"
    | "instituicao_id"
    | "course"
    | "semester"
    | "current_password"
    | "email_code"
    | "telefone_code",
    string
  >
>;

export type ProfileContact = "email" | "telefone";

export type BrowserSession = {
  reference: string;
  current: boolean;
  agent: string | null;
  ip: string | null;
  last_activity: number;
};

const endpoint = API_ENDPOINTS.AUTH;

export const profileService = {
  async update(payload: ProfileChanges) {
    const { data } = await api.patch<AuthUser>(endpoint.ME, payload);
    return data;
  },

  async sendContactCode(
    field: ProfileContact,
    value: string,
    password: string,
  ) {
    const { data } = await api.post<{ destino_mascarado: string }>(
      endpoint.ME_CONTACT(field),
      { [field]: value, current_password: password },
    );
    return data;
  },

  async institutions(signal: AbortSignal) {
    const { data } = await api.get<{ id: number; name: string }[]>(
      endpoint.ME_INSTITUTIONS,
      { signal },
    );
    return data;
  },

  async avatar(version: string, signal: AbortSignal) {
    const { data } = await api.get<Blob>(endpoint.ME_AVATAR, {
      responseType: "blob",
      params: { v: version },
      signal,
    });
    return data;
  },

  async uploadAvatar(file: File) {
    const form = new FormData();
    form.append("avatar", file);
    const { data } = await api.post<AuthUser>(endpoint.ME_AVATAR, form, {
      headers: { "Content-Type": undefined },
    });
    return data;
  },

  async removeAvatar() {
    const { data } = await api.delete<AuthUser>(endpoint.ME_AVATAR);
    return data;
  },

  async sessions(signal?: AbortSignal) {
    const { data } = await api.get<BrowserSession[]>(endpoint.ME_SESSIONS, {
      signal,
    });
    return data;
  },

  async revokeSession(reference: string) {
    await api.delete(endpoint.ME_SESSION(reference));
  },
};
