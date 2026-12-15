"use client";

import { Pencil } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/buttons";
import {
  CpfInput,
  DateInput,
  Input,
  PasswordInput,
  PhoneInput,
  Select,
} from "@/components/form/inputs";
import {
  ModalSection,
  ModalSectionContent,
  ModalSectionHeader,
  ModalTitle,
} from "@/components/modal";
import { PerfilModal } from "@/components/ui/perfil/PerfilModal";
import {
  getProfileError,
  saveProfile,
} from "@/components/ui/perfil/perfilPresentation";
import {
  type ProfileChanges,
  type ProfileContact,
  profileService,
} from "@/services/api/modules/profile";
import type { AuthUser } from "@/types/auth";
import { cleanCpf, isValidCpf } from "@/utils/cpf";
import { scheduleFocusFirstFieldError } from "@/utils/focus-first-field-error";
import { cleanPhone, isValidPhone } from "@/utils/phone";

const contacts = ["email", "telefone"] as const;

function formValues(user: AuthUser) {
  return {
    name: user.name,
    cpf: cleanCpf(user.cpf ?? ""),
    data_nascimento: user.data_nascimento?.slice(0, 10) ?? "",
    email: user.email,
    telefone: cleanPhone(user.telefone ?? ""),
    endereco: user.student_profile?.endereco ?? "",
    matricula: String(user.matricula ?? ""),
    instituicao_id: String(user.student_profile?.instituicao_id ?? ""),
    course: user.student_profile?.course ?? "",
    semester: user.student_profile?.semester ?? "",
  };
}

type Field = keyof ReturnType<typeof formValues>;
type ContactCodes = Partial<
  Record<ProfileContact, { destination: string; masked: string; code: string }>
>;
type FieldErrors = Partial<Record<keyof ProfileChanges, string>>;

export function PerfilEditarModal({
  user,
  onClose,
  onSuccess,
}: {
  user: AuthUser;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [initial] = useState(() => formValues(user));
  const [values, setValues] = useState(initial);
  const [password, setPassword] = useState("");
  const [codes, setCodes] = useState<ContactCodes>({});
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");
  const [invalidBirthDate, setInvalidBirthDate] = useState(false);
  const [busy, setBusy] = useState<ProfileContact | "save">();
  const [institutions, setInstitutions] = useState<
    { id: number; name: string }[]
  >([]);
  const [institutionError, setInstitutionError] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const student = user.student_profile;
  const changes: ProfileChanges = {};
  for (const field of Object.keys(values) as Field[]) {
    if (values[field] !== initial[field]) changes[field] = values[field].trim();
  }
  const dirty = invalidBirthDate || Object.keys(changes).length > 0;
  const needsPassword = Object.keys(changes).some(
    (field) => !["name", "data_nascimento"].includes(field),
  );
  const requiredCodes = contacts.filter(
    (field) =>
      changes[field] !== undefined &&
      (field === "email" || user.phone_verification_required),
  );
  const institutionOptions = [
    ...(student
      ? [
          {
            value: initial.instituicao_id,
            label: student.instituicao ?? "Instituição atual",
          },
        ]
      : []),
    ...institutions
      .filter(({ id }) => String(id) !== initial.instituicao_id)
      .map(({ id, name }) => ({ value: String(id), label: name })),
  ];

  useEffect(() => {
    if (!student?.can_edit_academic_details) return;
    const controller = new AbortController();
    profileService
      .institutions(controller.signal)
      .then(setInstitutions)
      .catch(() => {
        if (!controller.signal.aborted) setInstitutionError(true);
      });
    return () => controller.abort();
  }, [student?.can_edit_academic_details]);

  function update(field: Field, value: string) {
    const normalized =
      field === "cpf"
        ? cleanCpf(value)
        : field === "telefone"
          ? cleanPhone(value)
          : value;
    setValues((current) => ({ ...current, [field]: normalized }));
    setErrors((current) => ({
      ...current,
      [field]: undefined,
      [`${field}_code`]: undefined,
    }));
    setMessage("");
  }

  function fieldProps(field: Field) {
    return {
      name: field,
      value: values[field],
      error: errors[field],
      onChange: (
        event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
      ) => update(field, event.target.value),
    };
  }

  function showErrors(fields: FieldErrors) {
    setErrors(fields);
    scheduleFocusFirstFieldError(form.current);
  }

  function handleError(error: unknown, fallback: string) {
    const result = getProfileError(error, fallback);
    if (Object.keys(result.fields).length) showErrors(result.fields);
    else setMessage(result.message);
  }

  function contactError(field: ProfileContact) {
    if (
      field === "email" &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())
    )
      return "Informe um e-mail válido.";
    if (field === "telefone" && !isValidPhone(values.telefone))
      return "Informe um celular brasileiro com DDD.";
  }

  async function sendCode(field: ProfileContact) {
    if (busy) return;
    const invalid = contactError(field);
    if (invalid || !password) {
      showErrors({
        [field]: invalid,
        current_password: password ? undefined : "Informe a senha atual.",
      });
      return;
    }
    setBusy(field);
    setMessage("");
    setErrors({});
    try {
      const destination = values[field].trim();
      const data = await profileService.sendContactCode(
        field,
        destination,
        password,
      );
      setCodes((current) => ({
        ...current,
        [field]:
          current[field]?.destination === destination
            ? current[field]
            : { destination, masked: data.destino_mascarado, code: "" },
      }));
    } catch (error) {
      handleError(error, "Não foi possível enviar o código. Tente novamente.");
    } finally {
      setBusy(undefined);
    }
  }

  async function submit() {
    if (busy || !dirty) return;
    const next: FieldErrors = {};
    if (invalidBirthDate)
      next.data_nascimento = "Informe uma data de nascimento válida.";
    for (const field of Object.keys(changes) as Field[]) {
      if (!changes[field]) next[field] = "Preencha este campo.";
    }
    if (changes.cpf && !isValidCpf(changes.cpf))
      next.cpf = "Informe um CPF válido.";
    if (changes.matricula && !/^[0-9]+$/.test(changes.matricula))
      next.matricula = "Informe uma matrícula numérica.";
    for (const field of contacts) {
      if (changes[field] !== undefined) next[field] = contactError(field);
    }
    if (needsPassword && !password)
      next.current_password = "Informe a senha atual.";
    for (const field of requiredCodes) {
      const record = codes[field];
      if (!record || record.destination !== changes[field])
        next[field] ||= "Envie um código para o novo contato.";
      else if (!/^\d{6}$/.test(record.code))
        next[field === "email" ? "email_code" : "telefone_code"] =
          "Informe o código de seis dígitos.";
    }
    if (Object.values(next).some(Boolean)) {
      showErrors(next);
      return;
    }
    setBusy("save");
    setMessage("");
    setErrors({});
    try {
      const updated = await saveProfile(() =>
        profileService.update({
          ...changes,
          ...(needsPassword ? { current_password: password } : {}),
          ...(requiredCodes.includes("email")
            ? { email_code: codes.email?.code }
            : {}),
          ...(requiredCodes.includes("telefone")
            ? { telefone_code: codes.telefone?.code }
            : {}),
        }),
      );
      if (updated) onSuccess();
    } catch (error) {
      handleError(error, "Não foi possível salvar o perfil. Tente novamente.");
    } finally {
      setBusy(undefined);
    }
  }

  return (
    <PerfilModal
      title="Editar perfil"
      description="Atualize os dados pessoais e de contato da sua conta."
      icon={<Pencil />}
      className="max-w-3xl"
      dirty={dirty}
      onClose={() => {
        if (!busy) onClose();
      }}
      onSave={() => form.current?.requestSubmit()}
      saveLoading={busy === "save"}
      saveDisabled={!dirty || Boolean(busy)}
    >
      <form
        ref={form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <fieldset disabled={Boolean(busy)} className="min-w-0 space-y-4">
          <ModalSection>
            <ModalSectionHeader>
              <ModalTitle>Dados pessoais</ModalTitle>
            </ModalSectionHeader>
            <ModalSectionContent className="grid gap-4 sm:grid-cols-2">
              <Input
                {...fieldProps("name")}
                data-modal-autofocus
                label="Nome completo"
                autoComplete="name"
                maxLength={255}
                required
              />
              <CpfInput
                {...fieldProps("cpf")}
                containerClassName="max-w-48"
                label="CPF"
              />
              <DateInput
                {...fieldProps("data_nascimento")}
                label="Data de nascimento"
                minYear={1900}
                onInvalidDateChange={(invalid) => {
                  setInvalidBirthDate(invalid);
                  setErrors((current) => ({
                    ...current,
                    data_nascimento: undefined,
                  }));
                }}
                error={
                  invalidBirthDate
                    ? "Informe uma data de nascimento válida."
                    : errors.data_nascimento
                }
              />
              {student && (
                <Input
                  {...fieldProps("endereco")}
                  autoComplete="street-address"
                  label="Endereço"
                  maxLength={255}
                />
              )}
            </ModalSectionContent>
          </ModalSection>

          <ModalSection>
            <ModalSectionHeader>
              <ModalTitle>Contato</ModalTitle>
            </ModalSectionHeader>
            <ModalSectionContent className="grid gap-4 sm:grid-cols-2">
              <div className="min-w-0 space-y-3">
                <Input
                  {...fieldProps("email")}
                  label="E-mail"
                  type="email"
                  autoComplete="email"
                  maxLength={255}
                  required
                />
                {requiredCodes.includes("email") &&
                  renderVerification("email", "e-mail")}
              </div>
              <div className="min-w-0 space-y-3">
                <PhoneInput
                  {...fieldProps("telefone")}
                  containerClassName="max-w-56"
                  label="Telefone"
                />
                {requiredCodes.includes("telefone") &&
                  renderVerification("telefone", "telefone")}
              </div>
              {requiredCodes.length > 0 && (
                <p className="text-sm text-content-secondary sm:col-span-2">
                  O contato atual continua em uso até você confirmar o novo com
                  o código enviado.
                </p>
              )}
            </ModalSectionContent>
          </ModalSection>

          {student && (
            <ModalSection>
              <ModalSectionHeader>
                <ModalTitle>Identificação e vínculo</ModalTitle>
              </ModalSectionHeader>
              <ModalSectionContent className="grid gap-4 sm:grid-cols-2">
                <Input
                  {...fieldProps("matricula")}
                  label="Matrícula"
                  inputMode="numeric"
                  maxLength={10}
                />
                {student.can_edit_academic_details && (
                  <>
                    <Select
                      {...fieldProps("instituicao_id")}
                      options={institutionOptions}
                      label="Instituição de ensino"
                    />
                    <Input
                      {...fieldProps("course")}
                      label="Curso"
                      maxLength={255}
                    />
                    <Input
                      {...fieldProps("semester")}
                      label="Semestre"
                      maxLength={255}
                    />
                  </>
                )}
                <p className="text-sm text-content-secondary sm:col-span-2">
                  {institutionError &&
                    "As opções de instituição estão indisponíveis no momento. "}
                  Use o{" "}
                  <Link
                    href="/recadastro"
                    className="font-semibold text-brand-700 underline"
                  >
                    recadastro
                  </Link>{" "}
                  ou o atendimento do transporte para alterações que exigem
                  revisão da linha ou do vínculo.
                </p>
              </ModalSectionContent>
            </ModalSection>
          )}

          {needsPassword && (
            <PasswordInput
              name="current_password"
              label="Senha atual"
              autoComplete="current-password"
              required
              error={errors.current_password}
              hint="Confirme sua identidade para enviar códigos e salvar estas alterações."
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setErrors((current) => ({
                  ...current,
                  current_password: undefined,
                }));
              }}
            />
          )}
          {message && (
            <p role="alert" className="text-sm text-danger-700">
              {message}
            </p>
          )}
        </fieldset>
      </form>
    </PerfilModal>
  );

  function renderVerification(field: ProfileContact, label: string) {
    const record = codes[field];
    const sent = record?.destination === changes[field];
    const codeField = field === "email" ? "email_code" : "telefone_code";
    return (
      <>
        <Button
          fullWidth={false}
          variant="secondary"
          onClick={() => void sendCode(field)}
          loading={busy === field}
        >
          {sent ? "Reenviar código" : "Enviar código"} para o {label}
        </Button>
        {sent && record && (
          <Input
            name={codeField}
            label={`Código do novo ${label}`}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
            error={errors[codeField]}
            hint={`Código enviado para ${record.masked}.`}
            value={record.code}
            onChange={(event) => {
              setCodes((current) => ({
                ...current,
                [field]: { ...record, code: event.target.value },
              }));
              setErrors((current) => ({ ...current, [codeField]: undefined }));
            }}
          />
        )}
      </>
    );
  }
}
