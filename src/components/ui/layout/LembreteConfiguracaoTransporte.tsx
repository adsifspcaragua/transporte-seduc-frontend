"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuthStore } from "@/contexts/auth-store";
import { useAuthz } from "@/hooks/use-authz";

const linkClassName = "font-semibold text-brand-700 underline";

/**
 * Lembrete para quem configura o transporte: sem veículo, pontos de embarque e
 * horários nas linhas, os estudantes não conseguem registrar presença pelo QR
 * Code. Aparece em todas as telas até a pessoa fechar no X; depois não volta
 * para essa conta naquele navegador.
 */
export function LembreteConfiguracaoTransporte() {
  const userId = useAuthStore((state) => state.user?.id);
  const { can } = useAuthz();
  const podeConfigurar = can("linhas.write") && can("veiculos.write");
  const armazenamento = `unibus.lembrete.configurar-linhas.${userId}`;
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    if (!userId || !podeConfigurar) {
      setVisivel(false);
      return;
    }
    try {
      setVisivel(!window.localStorage.getItem(armazenamento));
    } catch {
      // Sem armazenamento, o lembrete voltaria a cada tela: melhor não mostrar.
      setVisivel(false);
    }
  }, [armazenamento, podeConfigurar, userId]);

  if (!visivel) return null;

  return (
    <aside
      aria-labelledby="lembrete-configuracao-titulo"
      className="relative mb-6 rounded-lg border border-amber-200 bg-amber-50 p-5 pr-14"
    >
      <p id="lembrete-configuracao-titulo" className="font-bold text-slate-800">
        Lembrete: prepare as linhas para a presença
      </p>
      <p className="mt-2 text-sm leading-6 text-slate-700">
        Os estudantes só conseguem registrar presença pelo QR Code depois que
        cada linha tiver veículo, pontos de embarque e horários.
      </p>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-6 text-slate-700">
        <li>
          Cadastre as vans em{" "}
          <Link className={linkClassName} href="/transportes/recursos/veiculos">
            Veículos
          </Link>
          .
        </li>
        <li>
          Cadastre os locais de parada em{" "}
          <Link
            className={linkClassName}
            href="/transportes/recursos/pontos-de-embarque"
          >
            Pontos de embarque
          </Link>
          .
        </li>
        <li>
          Em{" "}
          <Link className={linkClassName} href="/transportes">
            Gestão do transporte
          </Link>
          , abra cada linha e preencha as abas <strong>Veículo e QR</strong>,{" "}
          <strong>Programação</strong> (horários) e{" "}
          <strong>Pontos de embarque</strong>.
        </li>
      </ol>
      <button
        aria-label="Fechar lembrete"
        className="absolute right-3 top-3 inline-flex size-9 items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-amber-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        onClick={() => {
          setVisivel(false);
          try {
            window.localStorage.setItem(armazenamento, "1");
          } catch {
            // Sem armazenamento, só fecha nesta tela.
          }
        }}
        type="button"
      >
        <X aria-hidden="true" className="size-5" />
      </button>
    </aside>
  );
}
