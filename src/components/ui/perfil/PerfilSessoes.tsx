"use client";

import { Monitor } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/buttons";
import { PerfilModal } from "@/components/ui/perfil/PerfilModal";
import { getProfileError } from "@/components/ui/perfil/perfilPresentation";
import {
  type BrowserSession,
  profileService,
} from "@/services/api/modules/profile";

function deviceLabel(agent: string | null) {
  const value = agent ?? "";
  const platforms = [
    [/Windows/, "Windows"],
    [/Android/, "Android"],
    [/iPhone|iPad/, "iOS"],
    [/Macintosh/, "macOS"],
    [/Linux/, "Linux"],
  ] as const;
  const browsers = [
    [/Edg/, "Edge"],
    [/OPR/, "Opera"],
    [/Firefox|FxiOS/, "Firefox"],
    [/Chrome|CriOS/, "Chrome"],
    [/Safari/, "Safari"],
  ] as const;
  const platform = platforms.find(([match]) => match.test(value))?.[1];
  const browser = browsers.find(([match]) => match.test(value))?.[1];
  return [platform, browser].filter(Boolean).join(" · ") || "Navegador";
}

const activityFormat = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
});

export function PerfilSessoes() {
  const [sessions, setSessions] = useState<BrowserSession[]>();
  const [pending, setPending] = useState<BrowserSession>();
  const [loading, setLoading] = useState(false);
  const [listError, setListError] = useState("");
  const [revokeError, setRevokeError] = useState("");
  const [message, setMessage] = useState("");
  const loadSessions = useCallback(async (signal?: AbortSignal) => {
    setListError("");
    try {
      setSessions(await profileService.sessions(signal));
    } catch (error) {
      if (!signal?.aborted) {
        setListError(
          getProfileError(error, "Não foi possível carregar as sessões.")
            .message,
        );
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadSessions(controller.signal);
    return () => controller.abort();
  }, [loadSessions]);

  async function revoke() {
    if (!pending || loading) return;
    const { reference } = pending;
    setRevokeError("");
    setLoading(true);
    try {
      await profileService.revokeSession(reference);
      setSessions((current) =>
        current?.filter((session) => session.reference !== reference),
      );
      setPending(undefined);
      setMessage("Sessão encerrada.");
      requestAnimationFrame(() =>
        document.getElementById("perfil-sessoes")?.focus(),
      );
    } catch (error) {
      setRevokeError(
        getProfileError(error, "Não foi possível encerrar a sessão.").message,
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-labelledby="perfil-sessoes"
      className="space-y-4 border-t border-border-subtle pt-5"
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-050/70 text-brand-700"
        >
          <Monitor className="size-5" />
        </span>
        <div>
          <h3
            id="perfil-sessoes"
            tabIndex={-1}
            className="font-semibold text-brand-700"
          >
            Sessões do navegador
          </h3>
          <p className="mt-1 text-sm text-content-secondary">
            Gerencie suas sessões ativas em outros navegadores e dispositivos.
          </p>
        </div>
      </div>
      {listError ? (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-danger-700">
            {listError}
          </p>
          <Button
            fullWidth={false}
            variant="secondary"
            onClick={() => void loadSessions()}
          >
            Tentar novamente
          </Button>
        </div>
      ) : !sessions ? (
        <output className="text-sm text-content-muted">
          Carregando sessões…
        </output>
      ) : (
        <ul className="space-y-2">
          {sessions.map((session) => (
            <li
              key={session.reference}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface-muted p-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-content-primary">
                  {deviceLabel(session.agent)}
                </p>
                <p className="break-words text-xs text-content-secondary">
                  {[
                    session.ip,
                    activityFormat.format(
                      new Date(session.last_activity * 1000),
                    ),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              {session.current ? (
                <span className="rounded-full bg-approve-default/10 px-2 py-1 text-xs font-semibold text-approve-default">
                  Sessão atual
                </span>
              ) : (
                <Button
                  fullWidth={false}
                  variant="secondary"
                  aria-label={`Revogar sessão de ${deviceLabel(session.agent)} em ${session.ip ?? "IP desconhecido"} às ${activityFormat.format(new Date(session.last_activity * 1000))}`}
                  onClick={() => {
                    setPending(session);
                    setRevokeError("");
                    setMessage("");
                  }}
                >
                  Revogar
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      <output className="block text-sm text-approve-default">{message}</output>
      {pending && (
        <PerfilModal
          title="Revogar sessão?"
          icon={<Monitor />}
          description={deviceLabel(pending.agent)}
          onClose={() => setPending(undefined)}
          onSave={() => void revoke()}
          saveLoading={loading}
          saveLabel="Revogar sessão"
          saveVariant="danger"
        >
          <p className="text-sm text-content-secondary">
            O outro navegador será desconectado. Sua sessão atual continuará
            ativa.
          </p>
          {revokeError && (
            <p role="alert" className="mt-3 text-sm text-danger-700">
              {revokeError}
            </p>
          )}
        </PerfilModal>
      )}
    </section>
  );
}
