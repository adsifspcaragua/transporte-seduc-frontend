"use client";

import { isAxiosError } from "axios";
import { LockKeyhole } from "lucide-react";
import { type FormEvent, useRef, useState } from "react";
import { Button } from "@/components/buttons";
import { PasswordInput } from "@/components/form/inputs";
import { PerfilModal } from "@/components/ui/perfil/PerfilModal";
import { authService } from "@/services/api/modules/auth";
import type { ChangePasswordRequest } from "@/types/auth";
import { cn } from "@/utils/cn";
import { scheduleFocusFirstFieldError } from "@/utils/focus-first-field-error";

const emptyPasswords = {
  current_password: "",
  password: "",
  password_confirmation: "",
};

const passwordFields = [
  {
    name: "current_password",
    label: "Senha atual",
    autoComplete: "current-password",
  },
  { name: "password", label: "Nova senha", autoComplete: "new-password" },
  {
    name: "password_confirmation",
    label: "Confirme a nova senha",
    autoComplete: "new-password",
  },
] as const;

type PasswordErrors = Partial<Record<keyof ChangePasswordRequest, string>>;

const strengthLevels = [
  { label: "Muito fraca", minLength: 1, distinct: 1, fill: "bg-danger-700/65" },
  { label: "Fraca", minLength: 8, distinct: 4, fill: "bg-danger-700/65" },
  { label: "Média", minLength: 12, distinct: 6, fill: "bg-brand-600/60" },
  { label: "Forte", minLength: 16, distinct: 9, fill: "bg-approve-default/65" },
  {
    label: "Muito forte",
    minLength: 20,
    distinct: 12,
    fill: "bg-approve-default/65",
  },
];

function PasswordStrength({ password }: { password: string }) {
  const characters = Array.from(password.trim().toLowerCase());
  const distinct = new Set(characters).size;
  const level = strengthLevels.findLastIndex(
    ({ minLength, distinct: minDistinct }) =>
      characters.length >= minLength && distinct >= minDistinct,
  );
  const strength = strengthLevels[level];

  return (
    <div className="mt-2 space-y-1.5">
      <div aria-hidden="true" className="grid grid-cols-5 gap-1">
        {strengthLevels.map(({ label }, index) => (
          <span
            key={label}
            className={cn(
              "h-1 rounded-full",
              index <= level ? strength?.fill : "bg-border-subtle",
            )}
          />
        ))}
      </div>
      <output
        id="perfil-password-strength"
        className="block text-xs leading-5 text-content-secondary"
      >
        Força estimada da senha{strength ? `: ${strength.label}` : " —"}
      </output>
    </div>
  );
}

function validatePasswords(values: ChangePasswordRequest): PasswordErrors {
  const errors: PasswordErrors = {};
  if (!values.current_password.trim())
    errors.current_password = "Informe a senha atual.";
  if (!values.password.trim()) {
    errors.password = "Informe a nova senha.";
  } else if (Array.from(values.password).length < 8) {
    errors.password = "A nova senha deve ter pelo menos 8 caracteres.";
  } else if (
    new TextEncoder().encode(values.password).length > 72 ||
    values.password.includes("\0")
  ) {
    errors.password = "Use uma senha de até 72 bytes, sem caracteres nulos.";
  } else if (values.password === values.current_password) {
    errors.password = "Escolha uma senha diferente da atual.";
  }
  if (!values.password_confirmation) {
    errors.password_confirmation = "Confirme a nova senha.";
  } else if (values.password_confirmation !== values.password) {
    errors.password_confirmation = "A confirmação deve ser igual à nova senha.";
  }
  return errors;
}

export function PerfilSeguranca({
  onPasswordChanged,
}: {
  onPasswordChanged: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <output className="text-sm text-approve-default">{message}</output>
      <Button
        fullWidth={false}
        variant="primary"
        leftIcon={<LockKeyhole aria-hidden="true" />}
        onClick={() => {
          setMessage("");
          setOpen(true);
        }}
      >
        Alterar senha
      </Button>
      {open && (
        <AlterarSenhaModal
          onClose={() => setOpen(false)}
          onSuccess={(result) => {
            setOpen(false);
            setMessage(result);
            onPasswordChanged();
          }}
        />
      )}
    </div>
  );
}

function AlterarSenhaModal({
  onClose,
  onSuccess,
}: {
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const [saving, setSaving] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<ChangePasswordRequest>(emptyPasswords);
  const [errors, setErrors] = useState<PasswordErrors>({});
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const form = event.currentTarget;
    setError("");
    const validationErrors = validatePasswords(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      scheduleFocusFirstFieldError(form);
      return;
    }

    setSaving(true);
    try {
      const result = await authService.changePassword(values);
      onSuccess(result.message);
    } catch (requestError) {
      const data = isAxiosError<{
        message?: string;
        errors?: Partial<Record<keyof ChangePasswordRequest, string[]>>;
      }>(requestError)
        ? requestError.response?.data
        : undefined;
      const fieldErrors = {
        current_password: data?.errors?.current_password?.[0],
        password: data?.errors?.password?.[0],
        password_confirmation: data?.errors?.password_confirmation?.[0],
      };
      if (Object.values(fieldErrors).some(Boolean)) {
        setErrors(fieldErrors);
        scheduleFocusFirstFieldError(form);
      } else {
        setError(
          data?.message ?? "Não foi possível alterar a senha. Tente novamente.",
        );
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <PerfilModal
      title="Alterar senha"
      description="Confirme sua senha atual e escolha uma nova senha para acessar o UNIBUS."
      icon={<LockKeyhole />}
      onClose={onClose}
      onSave={() => formRef.current?.requestSubmit()}
      saveLoading={saving}
      saveLabel="Salvar senha"
      dirty={Object.values(values).some(Boolean)}
    >
      <form
        ref={formRef}
        className="space-y-5"
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="grid gap-5">
          {passwordFields.map(({ name, label, autoComplete }) => {
            const fieldError = errors[name];
            return (
              <div key={name} className="min-w-0">
                <PasswordInput
                  data-modal-autofocus={
                    name === "current_password" ? true : undefined
                  }
                  label={label}
                  name={name}
                  value={values[name]}
                  autoComplete={autoComplete}
                  maxLength={255}
                  disabled={saving}
                  required
                  hint={
                    name === "password"
                      ? "Use pelo menos 8 caracteres."
                      : undefined
                  }
                  error={fieldError}
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={
                    fieldError
                      ? `perfil-${name}-error`
                      : name === "password"
                        ? "perfil-password-strength"
                        : undefined
                  }
                  onChange={(event) => {
                    const next = { ...values, [name]: event.target.value };
                    setValues(next);
                    setErrors({});
                    setError("");
                  }}
                />
                {fieldError && (
                  <span className="sr-only" id={`perfil-${name}-error`}>
                    {fieldError}
                  </span>
                )}
                {name === "password" && (
                  <PasswordStrength password={values.password} />
                )}
              </div>
            );
          })}
        </div>
        {error && (
          <p className="text-sm text-danger-700" role="alert">
            {error}
          </p>
        )}
      </form>
    </PerfilModal>
  );
}
