export const API_ENDPOINTS = {
  AUTH: {
    CSRF_COOKIE: "/sanctum/csrf-cookie",
    LOGIN: "/login",
    MFA_VERIFY: "/auth/mfa/verificar",
    MFA_RESEND: "/auth/mfa/reenviar",
    LOGOUT: "/logout",
    ME: "/me",
    ME_PASSWORD: "/me/password",
    ME_CONTACT: (field: "email" | "telefone") => `/me/contact/${field}`,
    ME_INSTITUTIONS: "/me/institutions",
    ME_AVATAR: "/me/avatar",
    ME_SESSIONS: "/me/sessions",
    ME_SESSION: (reference: string) =>
      `/me/sessions/${encodeURIComponent(reference)}`,
    PASSWORD_EMAIL: "/password/email",
    PASSWORD_RESET: "/password/reset",
  },
  USERS: {
    BASE: "/users",
    BY_ID: (id: number | string) => `/users/${id}`,
    ACTIVATE: (id: number | string) => `/users/${id}/ativar`,
    INACTIVATE: (id: number | string) => `/users/${id}/inativar`,
  },
  INSCRICOES: {
    BASE: "/inscricoes",
    ANALISE: (id: number | string) => `/inscricoes/analise/${id}`,
    VALIDATE_STEP: "/inscricoes/validar-step",
    BY_ID: (id: number | string) => `/inscricoes/${id}`,
    DOCUMENTOS: (inscricaoId: number | string) =>
      `/inscricoes/${inscricaoId}/documentos`,
    DOCUMENTO_BY_ID: (
      inscricaoId: number | string,
      documentoId: number | string,
    ) => `/inscricoes/${inscricaoId}/documentos/${documentoId}`,
    INSTITUICOES: (inscricaoId: number | string) =>
      `/inscricoes/${inscricaoId}/instituicoes`,
    INSTITUICAO_BY_ID: (
      inscricaoId: number | string,
      instituicaoId: number | string,
    ) => `/inscricoes/${inscricaoId}/instituicoes/${instituicaoId}`,
  },
  RECADASTRO: {
    CONSULTA: "/reecadastro/consulta",
    CONSULTA_VERIFICAR: "/reecadastro/consulta/verificar",
    SOLICITACOES: "/reecadastro/solicitacoes",
    SOLICITACAO_BY_ID: (id: number | string) =>
      `/reecadastro/solicitacoes/${id}`,
    DOCUMENTOS: (id: number | string) =>
      `/reecadastro/solicitacoes/${id}/documentos`,
    FINALIZAR: (id: number | string) =>
      `/reecadastro/solicitacoes/${id}/finalizar`,
    ANALISE: (id: number | string) => `/reecadastro/solicitacoes/${id}/analise`,
    PERIODOS: "/reecadastro/periodos",
    PERIODO_BY_ID: (id: number | string) => `/reecadastro/periodos/${id}`,
    AUSENTES: (id: number | string) => `/reecadastro/periodos/${id}/ausentes`,
    INATIVAR_AUSENTES: (id: number | string) =>
      `/reecadastro/periodos/${id}/inativar-ausentes`,
    ABRIR_PERIODO: (id: number | string) => `/reecadastro/periodos/${id}/abrir`,
    FECHAR_PERIODO: (id: number | string) =>
      `/reecadastro/periodos/${id}/fechar`,
    DOWNLOAD_DOCUMENTO: (id: number | string) =>
      `/reecadastro/documentos/${id}/download`,
    ATUALIZAR_DADOS: (id: number | string) =>
      `/reecadastro/solicitacoes/${id}/dados`,
  },
  AREA_ESTUDANTE: {
    ACESSO: "/area-estudante/acesso",
    ACESSO_VERIFICAR: "/area-estudante/acesso/verificar",
  },
  CLASSIFICACAO: {
    LINHAS: "/classificacao/linhas",
    BY_LINHA: (linhaId: number | string) => `/classificacao/${linhaId}`,
  },
  INSTITUICOES: {
    BASE: "/instituicao",
  },
  CURSOS: {
    BASE: "/curso",
  },
  DASHBOARD: "/dashboard",
  LINHAS: {
    BASE: "/linha",
    BY_ID: (id: number | string) => `/linha/${id}`,
    ESTUDANTES: (id: number | string) => `/linha/${id}/estudantes`,
  },
  ESTUDANTES: {
    BASE: "/estudantes",
    COUNT: "/contar-estudantes",
    BY_ID: (id: number | string) => `/estudantes/${id}`,
    CONTA: (id: number | string) => `/estudantes/${id}/conta`,
    EXPORT: (type: "pdf" | "xlsx") => `/exportar-estudantes/${type}`,
  },
} as const;
