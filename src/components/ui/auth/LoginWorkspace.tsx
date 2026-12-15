"use client";

import axios from "axios";
import { ArrowRight, ListOrdered, LogIn } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/buttons";
import {
  Checkbox,
  CpfInput,
  Input,
  PasswordInput,
} from "@/components/form/inputs";
import {
  authDescriptionClassName,
  authInputClassName,
  authInputLabelClassName,
  authInputPlaceholderClassName,
  authPrimaryButtonPresentation,
} from "@/components/ui/auth/authPresentation";
import { useAuth } from "@/hooks/use-auth";
import { authService } from "@/services/api/modules/auth";
import {
  loginPath,
  readAuthPortal,
  recoveryPath,
} from "@/services/navigation/account-navigation";
import type { AuthPortal, MfaChallenge } from "@/types/auth";
import { cleanCpf, isValidCpf } from "@/utils/cpf";
import { scheduleFocusFirstFieldError } from "@/utils/focus-first-field-error";

type LoginFormData = {
  login: string;
  password: string;
};

type LoginFormErrors = {
  login?: string;
  password?: string;
  code?: string;
  form?: string;
  portal?: AuthPortal | null;
};

type TouchedFields = {
  login: boolean;
  password: boolean;
};

type ApiErrorResponse = {
  message?: string;
  portal?: unknown;
  errors?: {
    login?: string[];
    password?: string[];
    codigo?: string[];
  };
};

type ValidationOptions = {
  showRequired?: boolean;
  showFormat?: boolean;
};

type FormatValidationState = {
  login: boolean;
  password: boolean;
};

const REMEMBERED_LOGIN_STORAGE_KEY = "remembered-login";

function parseRetryAfterSeconds(value?: string | null) {
  if (!value) return 60;

  const seconds = Number(value);

  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.max(1, Math.ceil(seconds));
  }

  const retryDate = Date.parse(value);

  if (!Number.isNaN(retryDate)) {
    return Math.max(1, Math.ceil((retryDate - Date.now()) / 1000));
  }

  return 60;
}

function validateLoginField(
  value: string,
  { showRequired = false, showFormat = false }: ValidationOptions = {},
) {
  const cpf = cleanCpf(value);
  if (!cpf) {
    return showRequired ? "Este campo é obrigatório." : undefined;
  }

  if (!showFormat) return undefined;

  if (cpf.length < 11) return "Informe um CPF completo.";

  if (!isValidCpf(cpf)) {
    return "Informe um CPF válido.";
  }

  return undefined;
}

function validatePasswordField(
  value: string,
  { showRequired = false, showFormat = false }: ValidationOptions = {},
) {
  const passwordValue = value;

  if (!passwordValue.trim()) {
    return showRequired ? "Este campo é obrigatório." : undefined;
  }

  if (passwordValue.length < 4) {
    return showFormat ? "A senha deve ter no mínimo 4 caracteres." : undefined;
  }

  return undefined;
}

export function LoginWorkspace({ portal }: { portal: AuthPortal }) {
  const isStudent = portal === "estudante";
  const rememberedLoginStorageKey = isStudent
    ? "remembered-student-login"
    : REMEMBERED_LOGIN_STORAGE_KEY;
  const { signIn, verifySignIn } = useAuth();
  const formElementRef = useRef<HTMLFormElement | null>(null);
  const codeRef = useRef<HTMLInputElement | null>(null);
  const editedFieldsRef = useRef<TouchedFields>({
    login: false,
    password: false,
  });

  const [form, setForm] = useState<LoginFormData>({
    login: "",
    password: "",
  });

  const [errors, setErrors] = useState<LoginFormErrors>({});
  const [challenge, setChallenge] = useState<MfaChallenge | null>(null);
  const [code, setCode] = useState("");
  const [touched, setTouched] = useState<TouchedFields>({
    login: false,
    password: false,
  });
  const [formatValidationEnabled, setFormatValidationEnabled] =
    useState<FormatValidationState>({
      login: false,
      password: false,
    });
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [rememberLogin, setRememberLogin] = useState(false);
  const [rememberedLoginHydrated, setRememberedLoginHydrated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loginBlockedUntil, setLoginBlockedUntil] = useState<number | null>(
    null,
  );
  const [retryAfterSeconds, setRetryAfterSeconds] = useState(0);

  const isRateLimited = retryAfterSeconds > 0;
  const isSubmitDisabled = loading || isRateLimited;

  useEffect(() => {
    const rememberedLogin = window.localStorage.getItem(
      rememberedLoginStorageKey,
    );

    if (rememberedLogin) {
      setForm((prev) => ({
        ...prev,
        login: rememberedLogin,
      }));
      setRememberLogin(true);
    }

    setRememberedLoginHydrated(true);
  }, [rememberedLoginStorageKey]);

  useEffect(() => {
    if (challenge) codeRef.current?.focus();
  }, [challenge]);

  useEffect(() => {
    if (!rememberedLoginHydrated) return;

    if (!rememberLogin) {
      window.localStorage.removeItem(rememberedLoginStorageKey);
      return;
    }

    const loginValue = cleanCpf(form.login);

    if (!loginValue) {
      window.localStorage.removeItem(rememberedLoginStorageKey);
      return;
    }

    window.localStorage.setItem(rememberedLoginStorageKey, loginValue);
  }, [
    form.login,
    rememberLogin,
    rememberedLoginHydrated,
    rememberedLoginStorageKey,
  ]);

  useEffect(() => {
    if (!loginBlockedUntil) {
      setRetryAfterSeconds(0);
      return;
    }

    const blockedUntil = loginBlockedUntil;

    function updateCountdown() {
      const remaining = Math.max(
        0,
        Math.ceil((blockedUntil - Date.now()) / 1000),
      );

      setRetryAfterSeconds(remaining);

      if (remaining === 0) {
        setLoginBlockedUntil(null);
      }
    }

    updateCountdown();

    const interval = window.setInterval(updateCountdown, 1000);

    return () => window.clearInterval(interval);
  }, [loginBlockedUntil]);

  function handleInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.target;
    const fieldName = name === "cpf" ? "login" : name;

    if (fieldName === "login" || fieldName === "password") {
      editedFieldsRef.current[fieldName] = true;
    }

    const nextValue = value;

    setForm((prev) => ({
      ...prev,
      [fieldName]: nextValue,
    }));

    setErrors((prev) => {
      const nextErrors = {
        ...prev,
        form: undefined,
        portal: undefined,
      };

      if (fieldName === "login") {
        nextErrors.login = validateLoginField(nextValue, {
          showRequired: touched.login || hasSubmitted,
          showFormat: formatValidationEnabled.login || hasSubmitted,
        });
      }

      if (fieldName === "password") {
        nextErrors.password = validatePasswordField(nextValue, {
          showRequired: touched.password || hasSubmitted,
          showFormat: formatValidationEnabled.password || hasSubmitted,
        });
      }

      return nextErrors;
    });
  }

  function handleRememberLoginChange(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    setRememberLogin(event.target.checked);
  }

  function handleFieldBlur(event: React.FocusEvent<HTMLInputElement>) {
    const { name, value } = event.target;
    const fieldName = name === "cpf" ? "login" : name;

    if (fieldName === "login") {
      if (!editedFieldsRef.current.login) return;

      const loginError = validateLoginField(value, {
        showRequired: true,
        showFormat: true,
      });

      setTouched((prev) => ({ ...prev, login: true }));
      setFormatValidationEnabled((prev) => ({
        ...prev,
        login: Boolean(loginError && value.trim()),
      }));
      setErrors((prev) => ({
        ...prev,
        login: loginError,
      }));
    }

    if (fieldName === "password") {
      if (!editedFieldsRef.current.password) return;

      const passwordError = validatePasswordField(value, {
        showRequired: true,
        showFormat: true,
      });

      setTouched((prev) => ({ ...prev, password: true }));
      setFormatValidationEnabled((prev) => ({
        ...prev,
        password: Boolean(passwordError && value.trim()),
      }));
      setErrors((prev) => ({
        ...prev,
        password: passwordError,
      }));
    }
  }

  function validateForm() {
    const loginError = validateLoginField(form.login, {
      showRequired: true,
      showFormat: true,
    });
    const passwordError = validatePasswordField(form.password, {
      showRequired: true,
      showFormat: true,
    });

    setHasSubmitted(true);
    setTouched({
      login: true,
      password: true,
    });
    setFormatValidationEnabled({
      login: Boolean(loginError && form.login.trim()),
      password: Boolean(passwordError && form.password.trim()),
    });

    setErrors((prev) => ({
      ...prev,
      login: loginError,
      password: passwordError,
      form: undefined,
    }));

    return !loginError && !passwordError;
  }

  async function submitLogin(resend = false) {
    if (isSubmitDisabled) return;
    if (!challenge && !validateForm()) {
      scheduleFocusFirstFieldError(formElementRef.current);
      return;
    }
    if (challenge && !resend && !/^\d{6}$/.test(code)) {
      setErrors({ code: "Informe o código de 6 dígitos." });
      scheduleFocusFirstFieldError(formElementRef.current);
      return;
    }

    try {
      setLoading(true);
      setErrors({});

      if (challenge) {
        const challengeId = challenge.data.desafio_id;
        if (resend) {
          setChallenge(await authService.resendMfa(challengeId));
          setCode("");
        } else {
          await verifySignIn(challengeId, code);
        }
      } else {
        const result = await signIn({
          login: cleanCpf(form.login),
          password: form.password,
          portal,
        });
        if (result) {
          setForm((current) => ({ ...current, password: "" }));
          setChallenge(result);
        }
      }
    } catch (error) {
      if (axios.isAxiosError<ApiErrorResponse>(error)) {
        const apiErrors = error.response?.data?.errors;

        if (
          apiErrors?.login?.[0] ||
          apiErrors?.password?.[0] ||
          apiErrors?.codigo?.[0]
        ) {
          setErrors((prev) => ({
            ...prev,
            login: apiErrors.login?.[0] ?? prev.login,
            password: apiErrors.password?.[0] ?? prev.password,
            code: apiErrors.codigo?.[0],
            form: apiErrors.codigo?.[0]
              ? undefined
              : error.response?.data?.message,
          }));
          scheduleFocusFirstFieldError(formElementRef.current);
        } else if (error.response?.status === 401) {
          setErrors((prev) => ({
            ...prev,
            form: "Credenciais inválidas.",
          }));
        } else if (error.response?.status === 419) {
          setErrors((prev) => ({
            ...prev,
            form: "Sua sessão expirou. Tente novamente.",
          }));
        } else if (error.response?.status === 429) {
          const retryAfterHeader = error.response?.headers["retry-after"];
          const retryAfterValue = Array.isArray(retryAfterHeader)
            ? retryAfterHeader[0]
            : retryAfterHeader;
          const retryAfter = parseRetryAfterSeconds(retryAfterValue);

          setErrors((prev) => ({
            ...prev,
            form: undefined,
          }));
          setLoginBlockedUntil(Date.now() + retryAfter * 1000);
          setRetryAfterSeconds(retryAfter);
        } else if (
          error.response?.status === 422 ||
          error.response?.status === 403
        ) {
          setErrors((prev) => ({
            ...prev,
            form: error.response?.data?.message ?? "Dados inválidos.",
            portal: readAuthPortal(error.response?.data?.portal),
          }));
        } else {
          setErrors((prev) => ({
            ...prev,
            form: "Não foi possível entrar no sistema agora.",
          }));
        }
      } else {
        setErrors((prev) => ({
          ...prev,
          form: "Não foi possível entrar no sistema agora.",
        }));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen w-full overflow-hidden bg-surface-muted lg:h-screen">
      <div className="relative order-2 hidden h-full w-[63%] shrink-0 bg-brand-600 lg:block">
        <Image
          src={
            isStudent
              ? "/login/area-estudante.png"
              : "/login/secretaria-foto.png"
          }
          alt=""
          fill
          priority
          unoptimized
          sizes="63vw"
          className="rounded-bl-[15%] object-cover"
        />
        {/* Transparencia: a fila da lista de espera e publica, entao fica na
            primeira tela que qualquer pessoa ve, e nao escondida atras do
            login. A versao para celular fica no fim do cartao, porque a foto
            so aparece a partir do `lg`. */}
        <Link
          href="/classificacao"
          className="absolute right-8 top-8 z-10 inline-flex h-11 items-center gap-2 rounded-lg border border-white/70 bg-brand-800/40 px-5 text-sm font-semibold text-white shadow-sm backdrop-blur-sm transition-colors hover:border-white hover:bg-brand-800/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <ListOrdered aria-hidden="true" className="size-5" />
          Lista de espera (transparência)
        </Link>
      </div>

      <section className="relative order-1 flex min-h-screen w-full min-w-0 flex-1 items-center justify-center overflow-hidden px-6 py-8 lg:h-full lg:min-h-0 lg:px-12">
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[32%] rounded-tr-[7.5vw_17vh] bg-brand-600"
          aria-hidden="true"
        />

        <div className="relative z-10 flex min-w-0 max-w-128 flex-1 flex-col gap-6 rounded-2xl bg-surface-primary p-6 text-content-primary shadow-2xl shadow-brand-800/20 sm:p-8 lg:max-h-[calc(100vh-4rem)] lg:overflow-y-auto">
          <div className="flex w-full justify-center">
            <Image
              src="/logo_caraguatatuba.svg"
              width={633}
              height={175}
              alt="Logo da Prefeitura Municipal de Caraguatatuba"
              className="h-auto w-60"
            />
          </div>

          <div className="mx-auto flex w-full max-w-112.5 flex-col gap-6">
            <div className="space-y-2 text-center">
              <h1 className="text-2xl font-bold text-brand-600">
                {isStudent ? "Portal do estudante" : "Acesso administrativo"}
              </h1>

              <p className={authDescriptionClassName}>
                {isStudent
                  ? "Acesse sua conta e acompanhe seu transporte universitário."
                  : "Acesse o sistema de gestão do transporte universitário."}
              </p>
            </div>

            <div>
              <form
                ref={formElementRef}
                onSubmit={(event) => {
                  event.preventDefault();
                  void submitLogin();
                }}
                noValidate
                className="flex flex-col gap-5"
              >
                {challenge ? (
                  <>
                    <output className="text-sm text-content-secondary">
                      {challenge.message}
                    </output>
                    <Input
                      autoComplete="one-time-code"
                      className="rounded-full bg-surface-primary"
                      error={errors.code}
                      inputMode="numeric"
                      label="Código de verificação"
                      maxLength={6}
                      onChange={(event) => {
                        setCode(event.target.value.replace(/\D/g, ""));
                        setErrors({});
                      }}
                      ref={codeRef}
                      required
                      value={code}
                    />
                  </>
                ) : (
                  <>
                    <CpfInput
                      label="CPF"
                      name="cpf"
                      placeholder="Digite seu CPF"
                      required
                      value={form.login}
                      onChange={handleInputChange}
                      onBlur={handleFieldBlur}
                      error={errors.login}
                      autoComplete="username"
                      className={`${authInputClassName} ${authInputPlaceholderClassName}`}
                      labelClassName={authInputLabelClassName}
                    />
                    <PasswordInput
                      label="Senha"
                      name="password"
                      autoComplete="current-password"
                      required
                      value={form.password}
                      onChange={handleInputChange}
                      onBlur={handleFieldBlur}
                      error={errors.password}
                      className={authInputClassName}
                      labelClassName={authInputLabelClassName}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                      <Checkbox
                        name="rememberLogin"
                        variant="white"
                        label="Lembrar usuário"
                        checked={rememberLogin}
                        onChange={handleRememberLoginChange}
                        labelClassName="text-sm"
                      />
                      <Link
                        href={recoveryPath(portal)}
                        className="ml-auto text-sm font-semibold text-brand-600 underline underline-offset-4"
                      >
                        Esqueci minha senha
                      </Link>
                    </div>
                  </>
                )}

                {errors.form && (
                  <span
                    className="text-sm font-medium text-danger-700"
                    role="alert"
                  >
                    {errors.form}
                  </span>
                )}

                {isRateLimited && (
                  <span className="text-sm font-semibold text-danger-700">
                    Muitas tentativas. Tente novamente em {retryAfterSeconds}s.
                  </span>
                )}

                <Button
                  {...authPrimaryButtonPresentation}
                  type="submit"
                  leftIcon={<LogIn />}
                  loading={loading}
                  disabled={isRateLimited}
                >
                  {challenge
                    ? "Confirmar código"
                    : isStudent
                      ? "Entrar no portal"
                      : "Entrar"}
                </Button>

                {challenge && (
                  <div className="flex flex-wrap justify-between gap-2">
                    <Button
                      disabled={isSubmitDisabled}
                      fullWidth={false}
                      onClick={() => void submitLogin(true)}
                      variant="ghost"
                    >
                      Reenviar código
                    </Button>
                    <Button
                      disabled={loading}
                      fullWidth={false}
                      onClick={() => {
                        setChallenge(null);
                        setCode("");
                        setErrors({});
                      }}
                      variant="ghost"
                    >
                      Voltar à senha
                    </Button>
                  </div>
                )}
              </form>
            </div>
            {isStudent && !challenge && (
              <section
                className="space-y-3 text-center"
                aria-label="Inscrição no transporte universitário"
              >
                <div className="flex items-center gap-3 text-xs font-semibold text-content-muted">
                  <span className="h-px flex-1 bg-border-default" />
                  OU
                  <span className="h-px flex-1 bg-border-default" />
                </div>
                <p className="text-sm text-content-secondary">
                  Ainda não realizou sua inscrição no transporte universitário?
                </p>
                <Link
                  href="/area-aluno"
                  className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-full border border-brand-600/20 bg-surface-primary px-4 py-2 text-sm font-semibold text-brand-600 hover:bg-brand-600/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                >
                  Iniciar inscrição
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </section>
            )}
            <p className="text-center text-sm text-content-secondary">
              {errors.portal
                ? ""
                : isStudent
                  ? "É integrante da equipe? "
                  : "É estudante? "}
              <Link
                href={loginPath(
                  errors.portal ?? (isStudent ? "administrativo" : "estudante"),
                )}
                className="font-semibold text-brand-600 underline underline-offset-4"
              >
                {isStudent
                  ? "Acesse o portal administrativo."
                  : "Acesse o Portal do Estudante."}
              </Link>
            </p>
            <Link
              href="/classificacao"
              className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-full border border-brand-600/20 bg-surface-primary px-4 py-2 text-sm font-semibold text-brand-600 hover:bg-brand-600/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 lg:hidden"
            >
              <ListOrdered aria-hidden="true" className="size-4" />
              Lista de espera (transparência)
            </Link>
          </div>

          <p className="text-center text-sm text-content-muted">
            © 2026 Prefeitura Municipal de Caraguatatuba.
            <br />
            Todos os direitos reservados.
          </p>
        </div>
      </section>
    </main>
  );
}
