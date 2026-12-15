"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Input } from "@/components/form/inputs";
import { TextSkeleton } from "@/components/loading";
import { Pagination } from "@/components/pagination";
import { formatLastPresence } from "@/components/ui/linhas/linhaPresentation";
import { useAuthz } from "@/hooks/use-authz";
import { linhaService } from "@/services/api/modules/linha";
import type { Linha } from "@/types/inscricao";
import type { PaginatedLinhaEstudantes } from "@/types/linha";
import { TransporteResourcePanel } from "./TransporteResourcePanel";
import { transporteConfigs } from "./transporteConfig";

export function LinhaEstudantesSection({ linha }: { linha: Linha }) {
  const { can } = useAuthz();
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(15);
  const [search, setSearch] = useState("");
  const [data, setData] = useState<PaginatedLinhaEstudantes | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!can("estudantes.view")) return;
    let active = true;
    linhaService
      .listEstudantes(linha.id, page, perPage)
      .then((result) => {
        if (active) {
          setData(result);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setError("Não foi possível consultar estudantes da linha.");
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [can, linha.id, page, perPage]);
  if (!can("estudantes.view"))
    return <p role="alert">Seu perfil não permite consultar estudantes.</p>;
  const students =
    data?.data.filter((student) =>
      `${student.name} ${student.course ?? ""}`
        .toLocaleLowerCase("pt-BR")
        .includes(search.toLocaleLowerCase("pt-BR")),
    ) ?? [];
  const authorization = transporteConfigs.find(
    (item) => item.key === "autorizacoes",
  );
  return (
    <div className="space-y-5">
      <p className="text-sm text-content-muted">
        Ocupação ativa: {linha.ocupacao ?? "Não consultada"} de{" "}
        {linha.max_capacity ?? "Não informada"} lugares.
      </p>
      <Input
        containerClassName="max-w-sm"
        label="Pesquisar nesta página"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Nome ou curso"
      />
      {loading ? (
        <TextSkeleton />
      ) : error ? (
        <p role="alert">{error}</p>
      ) : (
        <div className="space-y-2">
          {students.map((student) => (
            <article
              key={student.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-subtle bg-white p-4 text-sm"
            >
              <div>
                <strong className="text-brand-700">{student.name}</strong>
                <p>
                  {student.course || "Curso não informado"} ·{" "}
                  {student.instituicao_name || "Instituição não informada"}
                </p>
                <p className="text-content-muted">
                  {student.situacao ||
                    student.status ||
                    "Situação não informada"}
                </p>
                <p className="text-content-muted">
                  {student.email || "E-mail não informado"} ·{" "}
                  {student.phone || "Telefone não informado"}
                </p>
                <p className="text-content-muted">
                  Última presença: {formatLastPresence(student.ultima_presenca)}
                </p>
              </div>
              <Link
                className="font-semibold text-brand-700 underline"
                href={`/estudantes?id=${student.id}`}
              >
                Abrir cadastro
              </Link>
            </article>
          ))}
          {!students.length && (
            <p className="rounded-lg bg-white p-4 text-sm">
              Nenhum estudante nesta página corresponde à pesquisa.
            </p>
          )}
          {data && (
            <Pagination
              className="rounded-xl border"
              currentPage={data.meta.current_page}
              from={data.meta.from}
              lastPage={data.meta.last_page}
              perPage={data.meta.per_page}
              to={data.meta.to}
              total={data.meta.total}
              onPageChange={(next) => {
                setLoading(true);
                setPage(next);
              }}
              onPerPageChange={(size) => {
                setLoading(true);
                setPage(1);
                setPerPage(size);
              }}
            />
          )}
        </div>
      )}
      {authorization && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-brand-700">
            Autorizações temporárias de outras linhas
          </h2>
          <TransporteResourcePanel config={authorization} />
        </section>
      )}
    </div>
  );
}
