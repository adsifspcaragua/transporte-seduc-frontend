"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/utils/cn";
import {
  DIARIO_LEGENDA,
  DIARIO_SITUACOES,
  monthLabel,
  shiftMonth,
} from "./diarioPresentation";

const navButton =
  "inline-flex size-9 items-center justify-center rounded-lg border border-border-default bg-white text-content-secondary transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:opacity-40";

/** Mês anterior, mês exibido e próximo mês (sem passar do mês atual). */
export function DiarioMesNav({
  mes,
  mesAtual,
  onChange,
}: {
  mes: string;
  mesAtual: string;
  onChange: (mes: string) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <button
        aria-label="Mês anterior"
        className={navButton}
        onClick={() => onChange(shiftMonth(mes, -1))}
        type="button"
      >
        <ChevronLeft aria-hidden="true" className="size-4" />
      </button>
      <output
        aria-live="polite"
        className="min-w-40 text-center text-base font-bold text-brand-700"
      >
        {monthLabel(mes)}
      </output>
      <button
        aria-label="Próximo mês"
        className={navButton}
        disabled={mes >= mesAtual}
        onClick={() => onChange(shiftMonth(mes, 1))}
        type="button"
      >
        <ChevronRight aria-hidden="true" className="size-4" />
      </button>
      {mes !== mesAtual && (
        <button
          className="ml-1 text-sm font-semibold text-brand-600 underline-offset-4 hover:underline"
          onClick={() => onChange(mesAtual)}
          type="button"
        >
          Mês atual
        </button>
      )}
    </div>
  );
}

export function DiarioLegenda({ className }: { className?: string }) {
  return (
    <ul
      aria-label="Legenda do diário"
      className={cn(
        "flex flex-wrap gap-x-4 gap-y-2 text-xs text-content-secondary",
        className,
      )}
    >
      {DIARIO_LEGENDA.map((situacao) => {
        const visual = DIARIO_SITUACOES[situacao];

        return (
          <li className="inline-flex items-center gap-1.5" key={situacao}>
            <span
              aria-hidden="true"
              className={cn(
                "inline-flex size-5 items-center justify-center rounded-md text-[0.65rem] font-bold",
                visual.className,
              )}
            >
              {visual.sigla}
            </span>
            {visual.label}
          </li>
        );
      })}
    </ul>
  );
}

/** Cartão de número do topo do diário. */
export function DiarioNumero({
  label,
  valor,
  tom,
  detalhe,
}: {
  label: string;
  valor: string | number;
  tom: "verde" | "vermelho" | "azul" | "neutro";
  detalhe?: string;
}) {
  const cores = {
    verde: "border-emerald-200 bg-emerald-50 text-emerald-700",
    vermelho: "border-danger-600/20 bg-danger-600/5 text-danger-600",
    azul: "border-brand-100 bg-brand-050/50 text-brand-700",
    neutro: "border-border-subtle bg-white text-content-primary",
  } as const;

  return (
    <div className={cn("rounded-xl border p-3 sm:p-4", cores[tom])}>
      <p className="text-[0.65rem] font-semibold uppercase tracking-wide opacity-80 sm:text-xs">
        {label}
      </p>
      <p className="mt-1 text-xl font-bold tabular-nums sm:text-2xl">{valor}</p>
      {detalhe && <p className="mt-0.5 text-xs opacity-80">{detalhe}</p>}
    </div>
  );
}
