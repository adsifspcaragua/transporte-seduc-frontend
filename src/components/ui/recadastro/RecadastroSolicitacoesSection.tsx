"use client";

import { CheckCircle2, Clock3 } from "lucide-react";
import { Button } from "@/components/buttons";
import { SearchInput, Select } from "@/components/form/inputs";
import { Skeleton } from "@/components/loading";
import { DataTable } from "@/components/table";
import { SectionHeader } from "@/components/ui/layout/PageHeader";
import type {
  PaginatedSolicitacoesRecadastro,
  PeriodoRecadastro,
  SolicitacaoRecadastro,
} from "@/types/recadastro";
import {
  formatRecadastroDate,
  formatRecadastroDateTime,
  getRecadastroBadgeClass,
  getRecadastroStatusLabel,
} from "./recadastroPresentation";

type RecadastroSolicitacoesSectionProps = {
  canAnalyze: boolean;
  loading: boolean;
  fetching?: boolean;
  solicitacoes: SolicitacaoRecadastro[];
  meta: PaginatedSolicitacoesRecadastro["meta"] | null;
  periodos: PeriodoRecadastro[];
  page: number;
  search: string;
  status: string;
  periodoId: string;
  onPageChange: (page: number) => void;
  onPerPageChange: (perPage: number) => void;
  onSearchChange: (search: string) => void;
  onStatusChange: (status: string) => void;
  onPeriodoChange: (id: string) => void;
  onAnalyze: (solicitacao: SolicitacaoRecadastro) => void;
};

const STATUS_OPTIONS = [
  { label: "Todos os status", value: "todos" },
  { label: "Pendente", value: "Pendente" },
  { label: "Em análise", value: "Em analise" },
  { label: "Com pendência", value: "Pendencia" },
  { label: "Aprovado", value: "Aprovado" },
  { label: "Rejeitado", value: "Rejeitado" },
];

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase("pt-BR"))
    .join("");
}

export function RecadastroSolicitacoesSection({
  canAnalyze,
  loading,
  fetching = false,
  solicitacoes,
  meta,
  periodos,
  page,
  search,
  status,
  periodoId,
  onPageChange,
  onPerPageChange,
  onSearchChange,
  onStatusChange,
  onPeriodoChange,
  onAnalyze,
}: RecadastroSolicitacoesSectionProps) {
  return (
    <section
      className="@container/solicitacoes min-w-0"
      data-tutorial="recadastro-solicitacoes"
    >
      <div className="flex min-w-0 flex-col gap-5 @min-[68rem]/solicitacoes:flex-row @min-[68rem]/solicitacoes:items-start @min-[68rem]/solicitacoes:justify-between">
        <SectionHeader title="Solicitações de recadastro" icon={<Clock3 />} />

        <div className="flex w-full min-w-0 flex-wrap items-start gap-3 @min-[68rem]/solicitacoes:max-w-2xl">
          <SearchInput
            aria-label="Buscar por estudante ou CPF"
            containerClassName="max-w-sm flex-[1_1_15rem]"
            onChange={(event) => onSearchChange(event.target.value)}
            onClear={() => onSearchChange("")}
            placeholder="Estudante ou CPF"
            value={search}
          />
          <Select
            aria-label="Filtrar solicitações por status"
            containerClassName="max-w-48"
            onChange={(event) => onStatusChange(event.target.value)}
            options={STATUS_OPTIONS}
            value={status}
          />
          {periodos.length > 0 && (
            <Select
              aria-label="Filtrar solicitações por período"
              className="pr-10"
              containerClassName="max-w-48"
              onChange={(event) => onPeriodoChange(event.target.value)}
              options={[
                { label: "Todos os períodos", value: "" },
                ...periodos.map((periodo) => ({
                  label: periodo.referencia,
                  value: String(periodo.id),
                })),
              ]}
              value={periodoId}
            />
          )}
        </div>
      </div>

      <DataTable
        data={solicitacoes}
        emptyMessage="Nenhuma solicitação encontrada"
        emptyDescription="Ajuste a busca ou o filtro de status para ver outros resultados."
        fetching={fetching}
        getRowKey={(solicitacao) => solicitacao.id}
        loading={loading}
        pagination={
          meta
            ? {
                currentPage: meta.current_page || page,
                from: meta.from,
                lastPage: meta.last_page,
                onPageChange,
                perPage: meta.per_page,
                onPerPageChange,
                to: meta.to,
                total: meta.total,
              }
            : undefined
        }
        skeleton={
          <div className="space-y-4 p-4">
            <span className="sr-only">Carregando solicitações…</span>
            {["primeira", "segunda", "terceira"].map((key) => (
              <Skeleton key={key} className="h-20 w-full rounded-lg" />
            ))}
          </div>
        }
        tableClassName="mt-5 shadow-none"
        renderRow={(solicitacao) => (
          <article className="flex min-w-0 flex-col gap-4 border-b border-border-subtle px-4 py-4 last:border-b-0 @min-[56rem]/solicitacoes:flex-row @min-[56rem]/solicitacoes:items-center @min-[56rem]/solicitacoes:justify-between">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                {getInitials(solicitacao.estudante.name)}
              </span>
              <div className="min-w-0">
                <h3 className="break-words text-sm font-bold text-content-primary">
                  {solicitacao.estudante.name}
                </h3>
                <p className="mt-1 break-words text-xs leading-5 text-content-muted">
                  {solicitacao.estudante.cpf || "CPF não informado"} ·{" "}
                  {solicitacao.periodo.referencia} ·{" "}
                  {solicitacao.documentos.length} documento(s)
                </p>
              </div>
            </div>

            <div className="flex min-w-0 flex-wrap items-center gap-3 @min-[56rem]/solicitacoes:justify-end">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${getRecadastroBadgeClass(solicitacao.status)}`}
              >
                {solicitacao.status === "Aprovado" && (
                  <CheckCircle2 className="size-3.5" />
                )}
                {getRecadastroStatusLabel(solicitacao.status)}
              </span>
              {solicitacao.aguarda_cronograma && (
                <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-700">
                  Cronograma pendente
                  {solicitacao.periodo.prazo_cronograma_ate &&
                    ` · até ${formatRecadastroDate(solicitacao.periodo.prazo_cronograma_ate)}`}
                </span>
              )}
              <div className="text-xs text-content-muted">
                <span className="block">Enviado em</span>
                <span className="font-semibold text-content-secondary">
                  {formatRecadastroDateTime(solicitacao.enviada_em)}
                </span>
              </div>
              {canAnalyze && solicitacao.status === "Em analise" && (
                <Button
                  className="min-h-9 py-1.5"
                  fullWidth={false}
                  onClick={() => onAnalyze(solicitacao)}
                  size="sm"
                  variant="primary"
                >
                  Analisar
                </Button>
              )}
            </div>
          </article>
        )}
      />
    </section>
  );
}
