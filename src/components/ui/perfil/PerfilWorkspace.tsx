"use client";

import { Camera, Check, ChevronRight, Shield, UserRound } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/buttons";
import {
  PerfilAvatar,
  PerfilFotoModal,
} from "@/components/ui/perfil/PerfilAvatar";
import { PerfilDadosPessoais } from "@/components/ui/perfil/PerfilDadosPessoais";
import { PerfilSeguranca } from "@/components/ui/perfil/PerfilSeguranca";
import { PerfilSessoes } from "@/components/ui/perfil/PerfilSessoes";
import {
  PerfilHeader,
  PerfilSkeleton,
  perfilGridClass,
  perfilPanelClass,
} from "@/components/ui/perfil/PerfilSkeleton";
import { getUserRoleLabel } from "@/components/ui/users/userPresentation";
import { useAuthStore } from "@/contexts/auth-store";
import { cn } from "@/utils/cn";

const sections = {
  dados: {
    title: "Dados pessoais",
    description: "Consulte as informações cadastradas na sua conta.",
    icon: UserRound,
  },
  seguranca: {
    title: "Segurança",
    description: "Altere a senha que você usa para acessar o UNIBUS.",
    icon: Shield,
  },
};

type Section = keyof typeof sections;
const sectionOrder: Section[] = ["dados", "seguranca"];

export function PerfilWorkspace({
  showHeader = true,
  initialSection = "dados",
}: {
  showHeader?: boolean;
  initialSection?: Section;
}) {
  const user = useAuthStore((state) => state.user);
  const [section, setSection] = useState<Section>(initialSection);
  const [editingPhoto, setEditingPhoto] = useState(false);
  const [photoMessage, setPhotoMessage] = useState("");
  const [sessionVersion, setSessionVersion] = useState(0);

  if (!user) return <PerfilSkeleton />;

  const active = sections[section];
  const SectionIcon = active.icon;
  const initials = user.name.trim().split(/\s+/);
  const initialsLabel = [
    initials[0],
    initials.length > 1 ? initials.at(-1) : undefined,
  ]
    .map((part) => Array.from(part ?? "")[0] ?? "")
    .join("")
    .toLocaleUpperCase("pt-BR");
  const roleLabel =
    user.roles
      .map((role) => {
        const label = getUserRoleLabel(role);
        return label === "Sem papel" ? role : label;
      })
      .join(", ") || "Sem papel";

  return (
    <div className="space-y-6">
      {showHeader && <PerfilHeader />}
      <div className={perfilGridClass}>
        <aside
          className={perfilPanelClass}
          aria-label="Resumo e navegação do perfil"
        >
          <div className="flex items-center gap-3 p-4 md:flex-col md:gap-4 md:px-5 md:py-6 md:text-center">
            <PerfilAvatar
              version={user.avatar_version}
              fallback={initialsLabel || <UserRound className="size-6" />}
              className="size-14 bg-brand-050/70 text-lg font-semibold text-brand-700 md:size-20 md:text-2xl"
            />
            <div className="min-w-0">
              <p className="break-words font-semibold leading-6 text-brand-700 md:text-lg">
                {user.name}
              </p>
              <p className="mt-0.5 break-words text-sm text-content-secondary">
                {roleLabel}
              </p>
              {user.ativo === true && (
                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-approve-default/10 px-2 py-1 text-xs font-semibold text-approve-default">
                  <Check className="size-3" aria-hidden="true" />
                  Conta ativa
                </span>
              )}
            </div>
          </div>
          <div className="space-y-2 px-4 pb-4 md:text-center">
            <Button
              fullWidth={false}
              leftIcon={<Camera aria-hidden="true" />}
              variant="secondary"
              onClick={() => {
                setPhotoMessage("");
                setEditingPhoto(true);
              }}
            >
              Alterar foto
            </Button>
            <output className="block text-sm text-approve-default empty:hidden">
              {photoMessage}
            </output>
          </div>
          {editingPhoto && (
            <PerfilFotoModal
              user={user}
              initials={initialsLabel}
              onClose={() => setEditingPhoto(false)}
              onSuccess={(message) => {
                setEditingPhoto(false);
                setPhotoMessage(message);
              }}
            />
          )}
          <nav
            aria-label="Seções do perfil"
            className="grid grid-cols-2 gap-2 border-t border-border-subtle p-2.5 md:grid-cols-1 md:p-3"
          >
            {sectionOrder.map((item) => {
              const { title, icon: Icon } = sections[item];
              const selected = item === section;
              return (
                <Button
                  key={item}
                  id={`perfil-nav-${item}`}
                  aria-controls="perfil-section"
                  aria-pressed={selected}
                  variant={selected ? "primary" : "secondary"}
                  className={cn(
                    "justify-start gap-2 rounded-xl px-2.5 text-left text-xs shadow-none sm:text-sm md:px-3",
                    !selected &&
                      "border-transparent text-content-secondary hover:bg-surface-muted hover:text-brand-700",
                  )}
                  leftIcon={<Icon aria-hidden="true" />}
                  rightIcon={
                    selected ? (
                      <ChevronRight
                        aria-hidden="true"
                        className="ml-0.5 hidden md:block"
                      />
                    ) : undefined
                  }
                  onClick={() => setSection(item)}
                >
                  {title}
                </Button>
              );
            })}
          </nav>
        </aside>
        <section
          id="perfil-section"
          aria-labelledby="perfil-section-title"
          className={perfilPanelClass}
        >
          <header className="flex items-center gap-3 border-b border-border-subtle px-4 py-5 sm:gap-4 sm:px-6">
            <span
              aria-hidden="true"
              className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-050/70 text-brand-700"
            >
              <SectionIcon className="size-5" />
            </span>
            <div className="min-w-0">
              <h2
                id="perfil-section-title"
                className="text-lg font-semibold leading-tight text-brand-700 sm:text-xl"
              >
                {active.title}
              </h2>
              <p className="mt-1 text-sm leading-5 text-content-muted">
                {active.description}
              </p>
            </div>
          </header>
          {section === "dados" ? (
            <PerfilDadosPessoais
              key={user.id}
              user={user}
              roleLabel={roleLabel}
            />
          ) : (
            <div className="space-y-5 px-4 py-5 sm:p-6">
              <PerfilSeguranca
                key={user.id}
                onPasswordChanged={() =>
                  setSessionVersion((version) => version + 1)
                }
              />
              <PerfilSessoes key={`${user.id}-${sessionVersion}`} />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
