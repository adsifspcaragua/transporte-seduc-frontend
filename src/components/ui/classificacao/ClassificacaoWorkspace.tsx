"use client";

import { ArrowLeft, ListOrdered } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Select } from "@/components/form/inputs";
import { DataTable, type DataTableColumn } from "@/components/table";
import { classificacaoService } from "@/services/api/modules/classificacao";
import type {
  ClassificacaoLinha,
  ClassificacaoPosicao,
} from "@/types/classificacao";

const TABLE_GRID_CLASS = "md:grid-cols-[6rem_1fr_12rem]";

const TABLE_COLUMNS: DataTableColumn[] = [
  { key: "posicao", label: "Posição" },
  { key: "name", label: "Nome" },
  { key: "inscrito_em", label: "Data de inscrição" },
];

function formatarData(valor: string | null) {
  if (!valor) return "—";

  const data = new Date(valor);

  if (Number.isNaN(data.getTime())) return "—";

  return data.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ClassificacaoWorkspace() {
  const [linhas, setLinhas] = useState<ClassificacaoLinha[]>([]);
  const [linhasError, setLinhasError] = useState("");
  const [linhaId, setLinhaId] = useState("");
  const [fila, setFila] = useState<ClassificacaoPosicao[]>([]);
  const [filaLoading, setFilaLoading] = useState(false);
  const [filaError, setFilaError] = useState("");

  useEffect(() => {
    let ativo = true;

    classificacaoService
      .linhas()
      .then((resultado) => {
        if (ativo) setLinhas(resultado);
      })
      .catch(() => {
        if (ativo) setLinhasError("Não foi possível carregar as linhas.");
      });

    return () => {
      ativo = false;
    };
  }, []);

  const carregarFila = useCallback(async (id: string) => {
    if (!id) {
      setFila([]);
      setFilaError("");
      return;
    }

    try {
      setFilaLoading(true);
      setFilaError("");
      const resultado = await classificacaoService.fila(id);
      setFila(resultado.classificacao);
    } catch {
      setFila([]);
      setFilaError("Não foi possível carregar a fila desta linha.");
    } finally {
      setFilaLoading(false);
    }
  }, []);

  useEffect(() => {
    carregarFila(linhaId);
  }, [carregarFila, linhaId]);

  const linhaSelecionada = linhas.find((linha) => String(linha.id) === linhaId);

  return (
    <main className="min-h-screen bg-brand-600 p-4 sm:p-8">
      <div className="mx-auto w-full max-w-5xl">
        <div className="mb-6 flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
          <Image
            alt="Prefeitura Municipal de Caraguatatuba"
            height={56}
            src="/logo_educacao_w.svg"
            width={150}
          />
          <Link
            className="inline-flex items-center gap-2 text-sm font-semibold text-white hover:underline"
            href="/area-aluno"
          >
            <ArrowLeft className="size-4" />
            Área do estudante
          </Link>
        </div>

        <section className="rounded-xl bg-white p-6 shadow-2xl sm:p-8">
          <div className="flex items-start gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
              <ListOrdered className="size-6" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-brand-600">
                Transparência
              </p>
              <h1 className="mt-1 text-2xl font-bold text-brand-700">
                Classificação da lista de espera
              </h1>
              <p className="mt-2 text-sm leading-6 text-content-muted">
                Escolha uma linha para consultar a ordem de espera. A posição
                segue a data da inscrição: quem se inscreveu antes está na
                frente.
              </p>
            </div>
          </div>

          <div className="mt-7 max-w-md">
            <Select
              error={linhasError}
              label="Linha"
              name="linha"
              onChange={(event) => setLinhaId(event.target.value)}
              options={linhas.map((linha) => ({
                label: linha.description
                  ? `${linha.name} — ${linha.description}`
                  : linha.name,
                value: String(linha.id),
              }))}
              placeholder="Selecione a linha"
              value={linhaId}
              variant="white"
            />
          </div>

          {linhaId ? (
            <div className="mt-7">
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-bold text-brand-700">
                  {linhaSelecionada?.name ?? "Linha"}
                </h2>
                {!filaLoading && !filaError ? (
                  <p className="text-sm text-content-muted">
                    {fila.length === 1
                      ? "1 estudante na fila"
                      : `${fila.length} estudantes na fila`}
                  </p>
                ) : null}
              </div>

              <DataTable
                columns={TABLE_COLUMNS}
                data={fila}
                emptyMessage="Nenhuma inscrição nesta linha no momento."
                errorMessage={filaError}
                errorTitle="Não foi possível carregar a fila"
                getRowKey={(posicao) => posicao.posicao}
                gridClassName={TABLE_GRID_CLASS}
                loading={filaLoading}
                onRetry={() => carregarFila(linhaId)}
                renderRow={(posicao) => (
                  <article className="grid gap-3 border-b border-brand-600/15 px-5 py-3 last:border-b-0 md:min-h-14 md:grid-cols-[6rem_1fr_12rem] md:items-center">
                    <span className="inline-flex w-fit items-center justify-center rounded-full bg-brand-100 px-3 py-1 text-sm font-bold text-brand-700">
                      {posicao.posicao}º
                    </span>
                    <p className="text-sm font-semibold text-slate-950">
                      {posicao.name}
                    </p>
                    <p className="text-sm text-slate-600">
                      {formatarData(posicao.inscrito_em)}
                    </p>
                  </article>
                )}
              />
            </div>
          ) : null}
        </section>
      </div>
    </main>
  );
}
