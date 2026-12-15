import { api, csrfClient } from "@/services/api/client";
import { API_ENDPOINTS } from "@/services/api/endpoints";
import { sharePendingRequest } from "@/services/api/pending-request";
import type {
  AuthUser,
  ChangePasswordRequest,
  LoginRequest,
  LoginResponse,
  MfaChallenge,
} from "@/types/auth";

async function ensureCsrfCookie() {
  await csrfClient.get(API_ENDPOINTS.AUTH.CSRF_COOKIE);
}

export const authService = {
  async csrfCookie() {
    await ensureCsrfCookie();
  },

  async login(payload: LoginRequest) {
    await ensureCsrfCookie();

    const { data } = await api.post<LoginResponse>(
      API_ENDPOINTS.AUTH.LOGIN,
      payload,
    );
    return data;
  },

  async verifyMfa(challengeId: string, code: string) {
    await api.post(API_ENDPOINTS.AUTH.MFA_VERIFY, {
      desafio_id: challengeId,
      codigo: code,
    });
  },

  async resendMfa(challengeId: string) {
    const { data } = await api.post<MfaChallenge>(
      API_ENDPOINTS.AUTH.MFA_RESEND,
      { desafio_id: challengeId },
    );
    return data;
  },

  me: sharePendingRequest(async () => {
    const { data } = await api.get<AuthUser>(API_ENDPOINTS.AUTH.ME);
    return data;
  }),

  async changePassword(payload: ChangePasswordRequest) {
    const { data } = await api.put<{ message: string }>(
      API_ENDPOINTS.AUTH.ME_PASSWORD,
      payload,
    );
    return data;
  },

  async logout() {
    const { data } = await api.post<{ message: string }>(
      API_ENDPOINTS.AUTH.LOGOUT,
    );
    return data;
  },
};
