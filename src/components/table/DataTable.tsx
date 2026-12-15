"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import { Fragment, type Key, type ReactNode } from "react";

import { Button } from "@/components/buttons";
import { Skeleton } from "@/components/loading";
import { Pagination } from "@/components/pagination";
import type { PaginationProps } from "@/components/pagination/Pagination";
import { cn } from "@/utils/cn";

export type DataTableColumn = {
  headerClassName?: string;
  key: string;
  label: ReactNode;
};

export type DataTablePaginationProps = PaginationProps;

export type DataTableProps<TData> = {
  columns?: DataTableColumn[];
  data: TData[];
  emptyDescription?: string;
  emptyMessage?: string;
  errorMessage?: string;
  errorTitle?: string;
  getRowKey: (row: TData) => Key;
  gridClassName?: string;
  headerClassName?: string;
  loading?: boolean;
  fetching?: boolean;
  onRetry?: () => void;
  pagination?: DataTablePaginationProps;
  retryLabel?: string;
  renderRow: (row: TData) => ReactNode;
  skeleton?: ReactNode;
  tableClassName?: string;
};

export default function DataTable<TData>({
  columns = [],
  data,
  emptyDescription,
  emptyMessage = "Nenhum registro encontrado.",
  errorMessage = "",
  errorTitle = "Não foi possível carregar os registros",
  getRowKey,
  gridClassName = "",
  headerClassName = "",
  loading = false,
  fetching = false,
  onRetry,
  pagination,
  retryLabel = "Tentar novamente",
  renderRow,
  skeleton,
  tableClassName = "",
}: DataTableProps<TData>) {
  const hasError = Boolean(errorMessage);

  return (
    <section
      aria-busy={loading || fetching}
      className={cn(
        "min-w-0 rounded-xl border border-border-subtle bg-surface-primary shadow-sm",
        tableClassName,
      )}
    >
      {fetching && !loading && (
        <output className="px-5 py-2 text-xs text-content-muted">
          Atualizando registros…
        </output>
      )}
      <div className="min-w-0 overflow-x-auto rounded-xl">
        {columns.length > 0 && (
          <div
            className={cn(
              "hidden bg-brand-600 px-5 py-3 text-xs font-semibold text-white md:grid",
              gridClassName,
              headerClassName,
            )}
          >
            {columns.map((column) => (
              <span className={column.headerClassName} key={column.key}>
                {column.label}
              </span>
            ))}
          </div>
        )}

        <Skeleton
          fallback={
            skeleton ?? (
              <div>
                <span className="sr-only">Carregando registros…</span>
                <div aria-hidden="true">
                  {[
                    "primeira",
                    "segunda",
                    "terceira",
                    "quarta",
                    "quinta",
                    "sexta",
                  ].map((row) => (
                    <div
                      key={row}
                      className={cn(
                        "grid gap-3 border-b border-border-subtle px-5 py-4 last:border-b-0 md:min-h-16 md:items-center",
                        gridClassName,
                      )}
                    >
                      {columns.map((column) => (
                        <Skeleton
                          key={column.key}
                          className="h-4 w-full rounded"
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )
          }
          loading={loading}
        >
          <div>
            {hasError && (
              <div
                className={cn(
                  "flex flex-col items-center gap-4 px-5 text-center",
                  data.length ? "py-4" : "py-14",
                )}
                role="alert"
              >
                <span className="flex size-11 items-center justify-center rounded-full bg-danger-600/10 text-danger-600">
                  <AlertCircle className="size-5" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-slate-950">
                    {errorTitle}
                  </h2>
                  <p className="mt-1 text-sm font-medium text-slate-500">
                    {errorMessage}
                  </p>
                </div>
                {onRetry && (
                  <Button
                    className="min-h-9 rounded px-4 py-1 text-sm"
                    fullWidth={false}
                    leftIcon={<RefreshCw />}
                    onClick={onRetry}
                    size="sm"
                    variant="secondary"
                  >
                    {retryLabel}
                  </Button>
                )}
              </div>
            )}
            {data.length === 0
              ? !hasError && (
                  <div className="px-5 py-14 text-center text-sm text-content-muted">
                    <p className="font-medium">{emptyMessage}</p>
                    {emptyDescription && (
                      <p className="mt-1">{emptyDescription}</p>
                    )}
                  </div>
                )
              : data.map((row) => (
                  <Fragment key={getRowKey(row)}>{renderRow(row)}</Fragment>
                ))}
          </div>
        </Skeleton>
      </div>

      {pagination && <Pagination {...pagination} />}
    </section>
  );
}
