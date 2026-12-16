"use client";

import { useState } from "react";
import { Button } from "@/components/buttons";
import { Select } from "@/components/form/inputs";
import { Skeleton } from "@/components/loading";
import { SectionHeader } from "@/components/ui/layout/PageHeader";
import { useCachedQuery } from "@/hooks/use-cached-query";
import { diarioLinhaQuery } from "@/services/api/modules/transporte";
import { linhasQuery } from "@/services/api/page-queries";
import type { DiarioLinha } from "@/types/diario";
import { cn } from "@/utils/cn";
import { transporteError } from "../transportes/transportePresentation";
import { DiarioLegenda, DiarioMesNav, DiarioNumero } from "./DiarioControles";
import {
  currentMonth,
  DIARIO_SITUACOES,
  DIAS_SEMANA_LETRA,
  dayMonthLabel,
  percentLabel,
  weekdaysLabel,
} from "./diarioPresentation";

function resumo(diario: DiarioLinha) {
  const presencas = diario.estudantes.reduce(
    (total, estudante) => total + estudante.totais.presencas,
    0,
  );
  const faltas = diario.estudantes.reduce(
    (total, estudante) => total + estudante.totais.faltas,
    0,
  );

  return {
    presencas,
    faltas,
    percentual:
      presencas + faltas > 0
        ? Math.round((presencas / (presencas + faltas)) * 1000) / 10
        : null,
  };
}

/**
 * Diário de classe da linha: estudantes nas linhas, dias do mês nas colunas.
 * Feriados e fins de semana ficam destacados na coluna inteira, e a falta só
 * aparece nos dias que cada estudante escolheu usar o ônibus.
 */
export function DiarioClasseLinha() {
  const mesAtual = currentMonth();
  const [mes, setMes] = useState(mesAtual);
  const [linhaEscolhida, setLinhaEscolhida] = useState("");
  const linhas = useCachedQuery(linhasQuery);
  const opcoes = (linhas.data ?? []).map((linha) => ({
    label: linha.name,
    value: String(linha.id),
  }));
  const linhaId = linhaEscolhida || opcoes[0]?.value || "";
  const result = useCachedQuery(linhaId ? diarioLinhaQuery : null, {
    linha_id: Number(linhaId),
    mes,
  });
  const diario = result.data;
  const hoje = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
  }).format(new Date());
  const feriados = diario?.dias.filter((dia) => dia.feriado) ?? [];
  const totaisDaLinha = diario ? resumo(diario) : null;

  return (
    <section className="space-y-5">
      <SectionHeader
        title="Diário de classe"
        description="Presenças e faltas do mês por estudante. A falta só conta nos dias da semana que o estudante escolheu usar o ônibus."
      />

      <div
        className="flex flex-wrap items-end justify-between gap-4 rounded-xl border border-border-subtle bg-white p-4"
        data-tutorial="diario-filtros"
      >
        <Select
          containerClassName="w-72 max-w-full"
          disabled={linhas.isLoading}
          label="Linha"
          name="diario_linha"
          onChange={(event) => setLinhaEscolhida(event.target.value)}
          options={opcoes}
          placeholder={
            linhas.isLoading ? "Carregando linhas…" : "Escolha a linha"
          }
          value={linhaId}
        />
        <DiarioMesNav mes={mes} mesAtual={mesAtual} onChange={setMes} />
      </div>

      {result.error && !diario ? (
        <div className="space-y-3 rounded-xl border border-border-subtle bg-white p-5">
          <p role="alert" className="text-sm text-danger-600">
            {transporteError(result.error).message}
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
          <span className="sr-only">Carregando o diário…</span>
          <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
            {["a", "b", "c", "d"].map((key) => (
              <Skeleton className="h-22 w-full rounded-xl" key={key} />
            ))}
          </div>
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
            <DiarioNumero
              label="Estudantes ativos"
              tom="neutro"
              valor={diario.estudantes.length}
            />
            <DiarioNumero
              label="Presenças no mês"
              tom="verde"
              valor={totaisDaLinha?.presencas ?? 0}
            />
            <DiarioNumero
              label="Faltas no mês"
              tom="vermelho"
              valor={totaisDaLinha?.faltas ?? 0}
            />
            <DiarioNumero
              label="Frequência da linha"
              tom="azul"
              valor={percentLabel(totaisDaLinha?.percentual ?? null)}
            />
          </div>

          {diario.estudantes.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border-default bg-white px-5 py-10 text-center text-sm text-content-muted">
              Nenhum estudante ativo nesta linha.
            </p>
          ) : (
            <div
              className="overflow-x-auto rounded-xl border border-border-subtle bg-white"
              data-tutorial="diario-grade"
            >
              <table className="w-full border-separate border-spacing-0 text-sm">
                <caption className="sr-only">
                  Diário de classe da {diario.linha.name}
                </caption>
                <thead>
                  <tr>
                    <th
                      className="sticky left-0 z-10 min-w-44 border-b border-border-subtle bg-white px-3 py-2 text-left text-xs font-semibold text-content-muted"
                      scope="col"
                    >
                      Estudante
                    </th>
                    {diario.dias.map((dia) => (
                      <th
                        className={cn(
                          "min-w-[1.375rem] border-b border-border-subtle px-0 py-2 text-center text-[0.65rem] font-semibold",
                          dia.feriado
                            ? "bg-amber-100 text-amber-900"
                            : dia.dia_semana === 0 || dia.dia_semana === 6
                              ? "bg-slate-50 text-content-muted"
                              : "text-content-secondary",
                          dia.data === hoje && "bg-brand-050/70 text-brand-700",
                        )}
                        key={dia.data}
                        scope="col"
                        title={dia.feriado ?? undefined}
                      >
                        <span className="block">
                          {Number(dia.data.slice(8))}
                        </span>
                        <span className="block font-normal opacity-70">
                          {DIAS_SEMANA_LETRA[dia.dia_semana]}
                        </span>
                      </th>
                    ))}
                    {["P", "F", "%"].map((rotulo) => (
                      <th
                        className="border-b border-border-subtle bg-surface-muted px-2 py-2 text-center text-xs font-bold text-content-secondary first-of-type:border-l"
                        key={rotulo}
                        scope="col"
                        title={
                          rotulo === "P"
                            ? "Presenças"
                            : rotulo === "F"
                              ? "Faltas"
                              : "Frequência"
                        }
                      >
                        {rotulo}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {diario.estudantes.map((estudante) => (
                    <tr className="group" key={estudante.id}>
                      <th
                        className="sticky left-0 z-10 border-b border-border-subtle bg-white px-3 py-2 text-left font-normal group-hover:bg-surface-muted"
                        scope="row"
                      >
                        <span className="block max-w-52 truncate font-semibold text-content-primary">
                          {estudante.name}
                        </span>
                        <span className="block text-xs text-content-muted">
                          {weekdaysLabel(estudante.dias_semana)}
                        </span>
                      </th>
                      {estudante.situacoes.map((situacao, indice) => {
                        const dia = diario.dias[indice];
                        const visual = DIARIO_SITUACOES[situacao];
                        const descricao = `${dayMonthLabel(dia.data)}: ${
                          situacao === "feriado" && dia.feriado
                            ? dia.feriado
                            : visual.label
                        }`;

                        return (
                          <td
                            className={cn(
                              "border-b border-border-subtle px-0 py-2 text-center group-hover:bg-surface-muted",
                              dia.feriado && "bg-amber-50",
                            )}
                            key={dia.data}
                          >
                            <span
                              aria-label={descricao}
                              className={cn(
                                "mx-auto flex size-5 items-center justify-center rounded text-[0.65rem] font-bold",
                                visual.className,
                              )}
                              role="img"
                              title={descricao}
                            >
                              {visual.sigla}
                            </span>
                          </td>
                        );
                      })}
                      <td className="border-b border-l border-border-subtle bg-surface-muted/60 px-2 text-center font-semibold tabular-nums text-emerald-700">
                        {estudante.totais.presencas}
                      </td>
                      <td className="border-b border-border-subtle bg-surface-muted/60 px-2 text-center font-semibold tabular-nums text-danger-600">
                        {estudante.totais.faltas}
                      </td>
                      <td className="border-b border-border-subtle bg-surface-muted/60 px-2 text-center text-xs font-semibold tabular-nums text-content-secondary">
                        {percentLabel(estudante.totais.percentual_presenca)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="space-y-2" data-tutorial="diario-legenda">
            <DiarioLegenda />

            {feriados.length > 0 && (
              <p className="text-sm text-content-secondary">
                <span className="font-semibold">
                  Feriados e dias sem operação:
                </span>{" "}
                {feriados
                  .map((dia) => `${dayMonthLabel(dia.data)} ${dia.feriado}`)
                  .join(" · ")}
              </p>
            )}
          </div>
        </>
      )}
    </section>
  );
}
