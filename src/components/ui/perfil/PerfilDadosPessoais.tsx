"use client";

import {
  CalendarDays,
  GraduationCap,
  IdCard,
  Layers,
  Mail,
  MapPin,
  Pencil,
  Phone,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/buttons";
import { PerfilEditarModal } from "@/components/ui/perfil/PerfilEditarModal";
import { perfilInfoGridClass } from "@/components/ui/perfil/PerfilSkeleton";
import type { AuthUser } from "@/types/auth";
import { cn } from "@/utils/cn";
import { formatCpf } from "@/utils/cpf";
import { formatPhone } from "@/utils/phone";

export function PerfilDadosPessoais({
  user,
  roleLabel,
}: {
  user: AuthUser;
  roleLabel: string;
}) {
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  const student = user.student_profile;
  const fields = [
    { label: "Nome completo", value: user.name, icon: UserRound },
    { label: "CPF", value: user.cpf && formatCpf(user.cpf), icon: IdCard },
    { label: "E-mail cadastrado", value: user.email, icon: Mail },
    {
      label: "Telefone",
      value: user.telefone && formatPhone(user.telefone),
      icon: Phone,
    },
    { label: "Papel de acesso", value: roleLabel, icon: Layers },
    {
      label: "Data de nascimento",
      value: user.data_nascimento?.slice(0, 10).split("-").reverse().join("/"),
      icon: CalendarDays,
    },
    ...(student
      ? [
          { label: "Matrícula", value: user.matricula, icon: IdCard },
          {
            label: "Instituição de ensino",
            value: student.instituicao,
            icon: GraduationCap,
          },
          { label: "Curso", value: student.course, icon: GraduationCap },
          { label: "Semestre", value: student.semester, icon: GraduationCap },
          { label: "Endereço", value: student.endereco, icon: MapPin },
        ]
      : []),
  ];
  return (
    <>
      <div className="@container px-4 py-5 sm:px-6 sm:py-6">
        <dl className={perfilInfoGridClass}>
          {fields.map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="flex min-h-16 min-w-0 items-center rounded-xl bg-surface-muted px-3 py-2.5 sm:px-4"
            >
              <span
                aria-hidden="true"
                className="mr-3 grid min-h-8 w-8 shrink-0 place-items-center border-r border-border-subtle pr-2 text-brand-700 sm:mr-4 sm:w-10 sm:pr-3"
              >
                <Icon className="size-5" />
              </span>
              <div className="min-w-0">
                <dt className="text-xs font-medium text-content-secondary sm:text-sm">
                  {label}
                </dt>
                <dd
                  className={cn(
                    "mt-0.5 text-sm font-medium leading-5 [overflow-wrap:anywhere] sm:text-base",
                    value ? "text-content-primary" : "text-content-muted",
                  )}
                >
                  {value || "Não informado"}
                </dd>
              </div>
            </div>
          ))}
        </dl>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle px-4 py-4 sm:px-6">
        <output className="text-sm text-approve-default">{message}</output>
        <Button
          fullWidth={false}
          leftIcon={<Pencil aria-hidden="true" />}
          variant="primary"
          onClick={() => {
            setMessage("");
            setEditing(true);
          }}
        >
          Editar perfil
        </Button>
      </div>
      {editing && (
        <PerfilEditarModal
          user={user}
          onClose={() => setEditing(false)}
          onSuccess={() => {
            setEditing(false);
            setMessage("Perfil atualizado com sucesso.");
          }}
        />
      )}
    </>
  );
}
