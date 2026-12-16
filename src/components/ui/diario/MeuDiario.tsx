"use client";

import {
  Check,
  FileCheck2,
  Flag,
  type LucideIcon,
  Minus,
  X,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/buttons";
import { Skeleton } from "@/components/loading";
import { useCachedQuery } from "@/hooks/use-cached-query";
import { portalDiaryQuery } from "@/services/api/portal-queries";
import type { DiarioDia, DiarioSituacao } from "@/types/diario";
import { cn } from "@/utils/cn";
import { portalError } from "../portal-estudante/portalPresentation";
import { DiarioLegenda, DiarioMesNav, DiarioNumero } from "./DiarioControles";
import {
  calendarCells,
  currentMonth,
  DIARIO_SITUACOES,
  DIAS_SEMANA_CURTOS,
  percentLabel,
  weekdaysLabel,
} from "./diarioPresentation";

const CASA: Record<
  DiarioSituacao,
  {
    className: string;
    icone?: LucideIcon;
    iconeClassName?: string;
    texto?: string;
  }
> = {
  presente: {
    className: "border-emerald-200 bg-emerald-50",
    icone: Check,
    iconeClassName: "bg-emerald-500 text-white",
    texto: "Presente",
  },
  falta: {
    className: "border-danger-600/30 bg-danger-600/5",
    icone: X,
    iconeClassName: "bg-danger-600 text-white",
    texto: "Falta",
  },
  justificada: {
    className: "border-sky-200 bg-sky-50",
    icone: FileCheck2,
    iconeClassName: "bg-sky-500 text-white",
    texto: "Justificada",
  },
  feriado: {
    className: "border-amber-200 bg-amber-50",
    icone: Flag,
    iconeClassName: "bg-amber-400 text-amber-950",
    texto: "Feriado",
  },
  nao_usa: {
    className: "border-transparent bg-slate-50 text-slate-400",
    icone: Minus,
    iconeClassName: "text-slate-400",
    texto: "Não usa",
  },
  sem_viagem: {
    className: "border-dashed border-slate-200 bg-white text-slate-400",
    texto: "Sem viagem",
  },
  hoje: {
    className: "border-brand-600 bg-white ring-2 ring-brand-600/20",
    texto: "Hoje",
  },
  futuro: { className: "border-slate-100 bg-white text-slate-300" },
  antes: { className: "border-transparent bg-white text-slate-300" },
};

const formatoDia = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
});

function descricaoDoDia(dia: DiarioDia, situacao: DiarioSituacao) {
  const [ano, mes, numero] = dia.data.split("-").map(Number);
  const data = formatoDia.format(new Date(Date.UTC(ano, mes - 1, numero)));
  const motivo =
    situacao === "feriado" && dia.feriado ? ` (${dia.feriado})` : "";

  return `${data}: ${DIARIO_SITUACOES[situacao].label}${motivo}`;
}

/**
 * Calendário do mês do estudante, como um diário de classe: cada dia mostra
 * se ele embarcou, faltou, se era feriado ou um dia em que ele não usa o
 * ônibus. A falta só existe nos dias que ele escolheu.
 */
export function MeuDiario() {
  const mesAtual = currentMonth();
  const [mes, setMes] = useState(mesAtual);
  const result = useCachedQuery(portalDiaryQuery, mes);
  const diario = result.data?.mes === mes ? result.data : undefined;

  return (
    <section aria-label="Calendário de frequência" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <DiarioMesNav mes={mes} mesAtual={mesAtual} onChange={setMes} />
        {diario?.linha && (
          <p className="text-sm text-content-secondary">{diario.linha.name}</p>
        )}
      </div>

      {result.error && !diario ? (
        <div className="space-y-3 rounded-xl border border-border-subtle bg-white p-5">
          <p role="alert" className="text-sm text-danger-600">
            {portalError(result.error)}
          </p>
          <Button
            fullWidth={false}
            size="sm"
            variant="secondary"
            onClick={() => void result.refresh()}
          >
            Tentar novamente
          </Button>
        </div>
      ) : !diario ? (
        <div className="space-y-3" aria-busy="true">
          <span className="sr-only">Carregando o calendário…</span>
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {["a", "b", "c"].map((key) => (
              <Skeleton className="h-22 w-full rounded-xl" key={key} />
            ))}
          </div>
          <Skeleton className="h-80 w-full rounded-xl" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <DiarioNumero
              label="Presenças"
              tom="verde"
              valor={diario.totais.presencas}
            />
            <DiarioNumero
              label="Faltas"
              tom="vermelho"
              valor={diario.totais.faltas}
              detalhe={
                diario.totais.justificadas > 0
                  ? `${diario.totais.justificadas} justificada(s) à parte`
                  : undefined
              }
            />
            <DiarioNumero
              label="Frequência no mês"
              tom="azul"
              valor={percentLabel(diario.totais.percentual_presenca)}
            />
          </div>

          <p
            className="rounded-lg border border-brand-100 bg-brand-050/40 px-4 py-3 text-sm text-content-secondary"
            data-tutorial="diario-dias"
          >
            Você usa o ônibus em:{" "}
            <strong className="text-brand-700">
              {weekdaysLabel(diario.dias_semana)}
            </strong>
            . A falta só conta nesses dias. Para mudar os dias, atualize no
            recadastro.
          </p>

          <div
            className="rounded-xl border border-border-subtle bg-white p-3 sm:p-4"
            data-tutorial="diario-calendario"
          >
            <div
              aria-hidden="true"
              className="mb-2 grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-content-muted sm:gap-2"
            >
              {DIAS_SEMANA_CURTOS.map((nome) => (
                <span key={nome}>{nome}</span>
              ))}
            </div>
            <ol className="grid grid-cols-7 gap-1.5 sm:gap-2">
              {calendarCells(diario.dias).map((indice, posicao) => {
                if (indice === null) {
                  return (
                    <li
                      aria-hidden="true"
                      className="min-h-14 sm:min-h-20"
                      // biome-ignore lint/suspicious/noArrayIndexKey: casas vazias não têm identidade própria.
                      key={`vazio-${posicao}`}
                    />
                  );
                }

                const dia = diario.dias[indice];
                const situacao = diario.situacoes[indice];
                const casa = CASA[situacao];
                const Icone = casa.icone;

                return (
                  <li
                    aria-label={descricaoDoDia(dia, situacao)}
                    className={cn(
                      "flex min-h-14 flex-col justify-between rounded-lg border p-1.5 transition-colors sm:min-h-20 sm:p-2",
                      casa.className,
                    )}
                    key={dia.data}
                    title={
                      situacao === "feriado" && dia.feriado
                        ? dia.feriado
                        : DIARIO_SITUACOES[situacao].label
                    }
                  >
                    <span className="text-xs font-bold sm:text-sm">
                      {Number(dia.data.slice(8))}
                    </span>
                    <span className="flex items-center gap-1">
                      {Icone && (
                        <span
                          className={cn(
                            "inline-flex size-5 shrink-0 items-center justify-center rounded-full sm:size-6",
                            casa.iconeClassName,
                          )}
                        >
                          <Icone
                            aria-hidden="true"
                            className="size-3 sm:size-3.5"
                          />
                        </span>
                      )}
                      {casa.texto && (
                        <span className="hidden truncate text-[0.7rem] font-semibold md:inline">
                          {situacao === "feriado" && dia.feriado
                            ? dia.feriado
                            : casa.texto}
                        </span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>

          <DiarioLegenda />
        </>
      )}
    </section>
  );
}
