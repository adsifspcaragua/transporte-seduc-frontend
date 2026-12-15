"use client";

import { type ChangeEvent, useEffect, useState } from "react";
import { Button } from "@/components/buttons";
import { PageSegments } from "@/components/pagination/Pagination";
import { Checkbox, Select } from "@/components/form/inputs";
import { useAuthz } from "@/hooks/use-authz";
import { useCachedQuery } from "@/hooks/use-cached-query";
import {
  transporteQuery,
  viagemReferenceQuery,
} from "@/services/api/modules/transporte";
import { linhasQuery, usersQuery } from "@/services/api/page-queries";
import type { TransporteMeta } from "@/types/transporte";
import type { TransporteField } from "./transporteConfig";
import {
  formatTransporteValue,
  getTransporteValue,
} from "./transportePresentation";

type Props = {
  field: TransporteField;
  value: string;
  disabled?: boolean;
  error?: string;
  onChange: (event: ChangeEvent<HTMLSelectElement | HTMLInputElement>) => void;
};

type ReferenceOption = { value: string; label: string };

function referenceOptions(records: unknown[]): ReferenceOption[] {
  return records.flatMap((record) => {
    const id = getTransporteValue(record, "id");
    const name =
      getTransporteValue(record, "name") ??
      getTransporteValue(record, "identificacao") ??
      getTransporteValue(record, "nome");
    const label = [
      name ?? getTransporteValue(record, "linha.name"),
      name ? getTransporteValue(record, "placa") : null,
      !name && getTransporteValue(record, "data")
        ? formatTransporteValue(getTransporteValue(record, "data"))
        : null,
      !name ? getTransporteValue(record, "sentido") : null,
      !name ? getTransporteValue(record, "horario_saida") : null,
      !name ? getTransporteValue(record, "veiculo.identificacao") : null,
    ]
      .filter(Boolean)
      .join(" — ");
    return id != null && label ? [{ value: String(id), label }] : [];
  });
}

export function useReferenceSearch() {
  const [text, setText] = useState("");
  const [query, setQuery] = useState({ text: "", page: 1 });
  const term = text.trim();

  useEffect(() => {
    if (term === query.text) return;
    const timeout = window.setTimeout(
      () => setQuery({ text: term, page: 1 }),
      300,
    );
    return () => window.clearTimeout(timeout);
  }, [query.text, term]);

  return {
    query,
    pending: term !== query.text,
    setText,
    movePage: (offset: number) =>
      setQuery((current) => ({ ...current, page: current.page + offset })),
  };
}

export function ReferenceSelect({
  field,
  value,
  disabled,
  error,
  onChange,
  records = [],
  options = referenceOptions(records),
  selected,
  fetching,
  failed,
  refresh,
  search,
  meta,
}: Props & {
  records?: unknown[];
  options?: ReferenceOption[];
  selected?: ReferenceOption;
  fetching: boolean;
  failed: boolean;
  refresh: () => void;
  search?: ReturnType<typeof useReferenceSearch>;
  meta?: TransporteMeta;
}) {
  const label = field.label;
  const [lastSelection, setLastSelection] = useState<ReferenceOption>();
  const currentOption = options.find((option) => option.value === value);
  const selection =
    currentOption ??
    selected ??
    (lastSelection?.value === value ? lastSelection : undefined);
  const pending = fetching || Boolean(search?.pending);
  const empty = options.length === 0;
  const selectOptions = [
    ...options,
    ...(!field.required && value ? [{ value: "", label: "Sem seleção" }] : []),
    ...(value && !currentOption
      ? [
          {
            value,
            label: selection?.label ?? "Registro selecionado",
            disabled: true,
          },
        ]
      : []),
  ];
  const status = failed
    ? "Não foi possível carregar os resultados."
    : pending
      ? "Buscando resultados…"
      : search && empty
        ? "Nenhum resultado encontrado."
        : search && meta && meta.last_page > 1
          ? `Página ${meta.current_page} de ${meta.last_page}`
          : undefined;

  return (
    <Select
      aria-label={label}
      containerClassName="max-w-sm flex-[1_1_17rem]"
      label={label}
      name={field.key}
      value={value}
      disabled={disabled}
      required={field.required}
      error={error}
      hint={field.hint}
      onChange={(event) => {
        const option = options.find(
          (entry) => entry.value === event.target.value,
        );
        setLastSelection(option);
        onChange(event);
      }}
      options={selectOptions}
      search={{
        label: `Pesquisar: ${label.toLocaleLowerCase("pt-BR")}`,
        onChange: search?.setText,
        pending,
        status,
        footer: (focusSearch) =>
          failed ? (
            <div className="p-2">
              <Button
                size="sm"
                fullWidth={false}
                variant="secondary"
                onClick={() => {
                  focusSearch();
                  refresh();
                }}
              >
                Tentar novamente
              </Button>
            </div>
          ) : search && meta && meta.last_page > 1 ? (
            <div className="flex justify-end p-2">
              <PageSegments
                compact
                currentPage={search.query.page}
                lastPage={meta.last_page}
                disabled={pending}
                onPageChange={(next) => {
                  focusSearch();
                  search.movePage(next > search.query.page ? 1 : -1);
                }}
              />
            </div>
          ) : undefined,
      }}
    />
  );
}

export function TransporteLinhaField(props: Props) {
  const result = useCachedQuery(linhasQuery);
  return (
    <ReferenceSelect
      {...props}
      records={result.data ?? []}
      fetching={result.isLoading}
      failed={Boolean(result.error)}
      refresh={() => void result.refresh()}
    />
  );
}

export function TransporteResponsavelField(props: Props) {
  const result = useCachedQuery(usersQuery);
  return (
    <ReferenceSelect
      {...props}
      records={result.data ?? []}
      fetching={result.isLoading}
      failed={Boolean(result.error)}
      refresh={() => void result.refresh()}
    />
  );
}

export function TransporteLinhasField({
  field,
  value,
  disabled,
  error,
  onChange,
}: Props) {
  const result = useCachedQuery(linhasQuery);
  const selected = value.split(",").filter(Boolean);
  return (
    <fieldset
      disabled={disabled || result.isLoading || Boolean(result.error)}
      className="min-w-0 basis-full space-y-3"
    >
      <legend className="mb-2 text-sm font-medium">Linhas vinculadas</legend>
      <p className="text-xs text-content-muted">
        Selecione as linhas atendidas. Sem seleção, a instituição ficará sem
        vínculos.
      </p>
      <div className="grid max-h-60 gap-3 overflow-y-auto p-1 sm:grid-cols-2">
        {(result.data ?? []).map((line) => (
          <Checkbox
            key={line.id}
            label={line.name}
            checked={selected.includes(String(line.id))}
            onChange={(event) => {
              const next = event.target.checked
                ? [...selected, String(line.id)]
                : selected.filter((id) => id !== String(line.id));
              onChange({
                target: { name: field.key, value: next.join(",") },
              } as ChangeEvent<HTMLInputElement>);
            }}
          />
        ))}
      </div>
      {result.isLoading ? (
        <output className="text-xs">Carregando linhas...</output>
      ) : result.error ? (
        <p role="alert" className="text-sm text-danger-600">
          Não foi possível carregar as linhas. Feche o formulário e tente
          novamente.
        </p>
      ) : result.data?.length === 0 ? (
        <p className="text-xs text-content-muted">Nenhuma linha cadastrada.</p>
      ) : null}
      {error && (
        <p role="alert" className="text-sm text-danger-600">
          {error}
        </p>
      )}
    </fieldset>
  );
}

function LinhasPorNome({ ids }: { ids: unknown[] }) {
  const result = useCachedQuery(linhasQuery);
  if (result.isLoading) return "Carregando linhas…";
  const names = new Map(
    result.data?.map((line) => [String(line.id), line.name]),
  );
  return ids
    .map((id) => names.get(String(id)) ?? "Linha indisponível")
    .join(", ");
}

export function TransporteLinhasVinculadas({ value }: { value: unknown }) {
  const { can } = useAuthz();
  if (!Array.isArray(value) || value.length === 0) return "Sem vínculos";
  if (!can("linhas.view")) return `${value.length} linha(s) vinculada(s)`;
  return <LinhasPorNome ids={value} />;
}

export function TransporteReferenceField(
  props: Props & { resource: "veiculos" | "pontos" },
) {
  const result = useCachedQuery(transporteQuery, props.resource, {});
  return (
    <ReferenceSelect
      {...props}
      records={result.data?.data ?? []}
      fetching={result.isLoading}
      failed={Boolean(result.error)}
      refresh={() => void result.refresh()}
    />
  );
}

export function TransporteViagemField(props: Props) {
  const search = useReferenceSearch();
  const result = useCachedQuery(transporteQuery, "viagens", {
    page: search.query.page,
    per_page: 15,
    ...(search.query.text ? { search: search.query.text } : {}),
  });
  const records = result.data?.data ?? [];
  const absent =
    props.value &&
    !records.some(
      (record) => String(getTransporteValue(record, "id")) === props.value,
    );
  const selected = useCachedQuery(
    viagemReferenceQuery,
    absent ? props.value : "",
  );
  return (
    <ReferenceSelect
      {...props}
      records={records}
      selected={referenceOptions(selected.data ? [selected.data] : [])[0]}
      fetching={result.isLoading || result.isFetching}
      failed={Boolean(result.error)}
      refresh={() => void result.refresh()}
      search={search}
      meta={result.data?.meta}
    />
  );
}
