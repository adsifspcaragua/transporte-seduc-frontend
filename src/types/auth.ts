export type AuthPortal = "administrativo" | "estudante";

export type AuthUser = {
  id: number;
  name: string;
  email: string;
  cpf?: string | null;
  matricula?: number | string | null;
  data_nascimento?: string | null;
  telefone?: string | null;
  ativo?: boolean;
  avatar_version?: string | null;
  phone_verification_required?: boolean;
  student_profile?: {
    instituicao_id: number;
    instituicao: string | null;
    endereco: string;
    can_edit_academic_details: boolean;
    course: string | null;
    semester: string | null;
  } | null;
  roles: string[];
  permissions: string[];
  portal?: AuthPortal | null;
  created_at?: string;
  updated_at?: string;
};

export type ChangePasswordRequest = {
  current_password: string;
  password: string;
  password_confirmation: string;
};

export type AuthStatus = "unknown" | "authenticated" | "guest";

export type LoginRequest = {
  login: string;
  password: string;
  portal: AuthPortal;
};

export type MfaChallenge = {
  mfa_requerido: true;
  data: { desafio_id: string };
  message: string;
};

export type LoginResponse =
  | MfaChallenge
  | {
      mfa_requerido?: false;
      user: AuthUser;
    };
