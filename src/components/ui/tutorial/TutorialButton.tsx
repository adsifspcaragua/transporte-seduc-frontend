"use client";

import { CircleHelp } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useAuthz } from "@/hooks/use-authz";
import { cn } from "@/utils/cn";
import { type RoteiroTutorial, Tutorial } from "./Tutorial";

/**
 * Botão "Tutorial" do cabeçalho. Até a primeira vez que a pessoa abre, um
 * ponto chama a atenção para ele. Os passos que dependem de uma permissão que
 * a conta não tem ficam de fora.
 */
export function TutorialButton({
  roteiros,
  chave,
  className,
}: {
  roteiros: RoteiroTutorial[];
  chave: string;
  className?: string;
}) {
  const { canAny } = useAuthz();
  const [aberto, setAberto] = useState(false);
  const [novo, setNovo] = useState(false);
  const armazenamento = `unibus.tutorial.${chave}`;

  const visiveis = useMemo(
    () =>
      roteiros
        .map((roteiro) => ({
          ...roteiro,
          passos: roteiro.passos.filter(
            (passo) => !passo.permissoes || canAny(passo.permissoes),
          ),
        }))
        // Só a introdução e o fim não fazem um roteiro.
        .filter((roteiro) => roteiro.passos.some((passo) => passo.alvo)),
    [roteiros, canAny],
  );

  useEffect(() => {
    try {
      setNovo(!window.localStorage.getItem(armazenamento));
    } catch {
      setNovo(false);
    }
  }, [armazenamento]);

  if (visiveis.length === 0) return null;

  return (
    <>
      <button
        aria-haspopup="dialog"
        className={cn(
          "relative inline-flex h-10 items-center gap-2 rounded-md border border-brand-600/20 px-3 text-sm font-semibold text-brand-600 transition-colors hover:bg-brand-100/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
          className,
        )}
        onClick={() => {
          setAberto(true);
          setNovo(false);
          try {
            window.localStorage.setItem(armazenamento, "1");
          } catch {
            // Sem armazenamento, o ponto só volta a aparecer.
          }
        }}
        type="button"
      >
        <CircleHelp aria-hidden="true" className="size-5" />
        <span className="hidden sm:inline">Tutorial</span>
        <span className="sr-only sm:hidden">Tutorial</span>
        {novo && (
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 flex size-3"
          >
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-amber-400 opacity-75 motion-reduce:animate-none" />
            <span className="relative inline-flex size-3 rounded-full bg-amber-500" />
          </span>
        )}
      </button>
      {aberto && (
        <Tutorial roteiros={visiveis} onFechar={() => setAberto(false)} />
      )}
    </>
  );
}
