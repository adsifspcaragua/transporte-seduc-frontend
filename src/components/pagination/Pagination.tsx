"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { Select } from "@/components/form/inputs";
import { cn } from "@/utils/cn";

type PaginationItem = "end-ellipsis" | "start-ellipsis" | number;

type PageSegmentsProps = {
  currentPage: number;
  lastPage?: number;
  disabled?: boolean;
  hasNextPage?: boolean;
  compact?: boolean;
  onPageChange: (page: number) => void;
};

export type PaginationProps = PageSegmentsProps & {
  from?: number | null;
  perPage: number;
  perPageOptions?: number[];
  to?: number | null;
  total?: number;
  className?: string;
  onPerPageChange?: (perPage: number) => void;
};

const segmentClass =
  "grid h-[38px] min-w-10 place-items-center px-2 text-sm font-semibold";
const buttonClass =
  "cursor-pointer transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-default";
const inactiveClass =
  "bg-surface-primary text-content-secondary enabled:hover:bg-surface-muted enabled:hover:text-brand-700 disabled:text-content-disabled";

function getPageItems(currentPage: number, lastPage: number): PaginationItem[] {
  if (lastPage <= 8) {
    return Array.from({ length: lastPage }, (_, index) => index + 1);
  }

  if (currentPage <= 4) {
    return [1, 2, 3, 4, 5, 6, "end-ellipsis", lastPage - 1, lastPage];
  }

  if (currentPage >= lastPage - 3) {
    return [
      1,
      2,
      "start-ellipsis",
      lastPage - 5,
      lastPage - 4,
      lastPage - 3,
      lastPage - 2,
      lastPage - 1,
      lastPage,
    ];
  }

  return [
    1,
    "start-ellipsis",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "end-ellipsis",
    lastPage,
  ];
}

export default function Pagination({
  currentPage,
  disabled = false,
  from,
  lastPage,
  perPage,
  perPageOptions = [10, 15, 20, 30],
  to,
  total,
  className = "",
  hasNextPage,
  onPageChange,
  onPerPageChange,
}: PaginationProps) {
  const options = [...new Set([...perPageOptions, perPage])].sort(
    (a, b) => a - b,
  );
  const canChangePerPage = Boolean(onPerPageChange) && options.length > 1;

  if (total === 0 || (lastPage === 1 && !canChangePerPage)) {
    return null;
  }

  return (
    <div
      className={cn(
        "@container flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-b-xl border-t border-border-default bg-surface-primary px-4 py-3 sm:px-5",
        className,
      )}
    >
      {total !== undefined && (
        <p className="text-sm font-medium text-content-secondary">
          Mostrando {from ?? 0} até {to ?? 0} de {total} resultados
        </p>
      )}

      <nav
        aria-label="Paginação"
        className="flex min-w-0 max-w-full flex-wrap items-center gap-3"
      >
        <div className="flex items-center gap-2 text-sm font-medium text-content-secondary">
          <span aria-hidden="true">Por página</span>
          <Select
            aria-label="Por página"
            className="pl-3 pr-9"
            containerClassName="w-20"
            disabled={!canChangePerPage}
            onChange={(event) => {
              const value = Number(event.target.value);
              if (value !== perPage) onPerPageChange?.(value);
            }}
            options={options.map((option) => ({
              label: String(option),
              value: String(option),
            }))}
            rightElementClassName="right-2.5"
            value={String(perPage)}
          />
        </div>

        {lastPage !== 1 && (
          <PageSegments
            currentPage={currentPage}
            disabled={disabled}
            hasNextPage={hasNextPage}
            lastPage={lastPage}
            onPageChange={onPageChange}
          />
        )}
      </nav>
    </div>
  );
}

export function PageSegments({
  currentPage,
  lastPage,
  disabled = false,
  hasNextPage,
  compact = false,
  onPageChange,
}: PageSegmentsProps) {
  const safeCurrentPage = Math.max(
    1,
    Math.min(currentPage, lastPage ?? currentPage),
  );
  const pageItems =
    compact || lastPage === undefined
      ? [safeCurrentPage]
      : getPageItems(safeCurrentPage, lastPage);
  const canAdvance =
    lastPage === undefined ? hasNextPage : safeCurrentPage < lastPage;

  return (
    <div className="inline-flex max-w-full items-stretch gap-px overflow-hidden rounded-lg bg-border-default p-px">
      <button
        aria-label="Página anterior"
        className={cn(segmentClass, buttonClass, inactiveClass)}
        disabled={disabled || safeCurrentPage <= 1}
        onClick={() => onPageChange(safeCurrentPage - 1)}
        type="button"
      >
        <ChevronLeft className="size-4" />
      </button>

      {pageItems.map((item) => {
        if (typeof item !== "number") {
          return (
            <span
              aria-hidden="true"
              className={cn(
                segmentClass,
                "hidden bg-surface-primary text-content-muted @min-[34rem]:grid",
              )}
              key={item}
            >
              ...
            </span>
          );
        }

        const isActive = item === safeCurrentPage;

        return (
          <button
            aria-current={isActive ? "page" : undefined}
            className={cn(
              segmentClass,
              buttonClass,
              isActive
                ? "relative cursor-default bg-brand-700 text-content-inverse ring-1 ring-brand-700 focus-visible:outline-white"
                : cn(inactiveClass, "hidden @min-[34rem]:grid"),
            )}
            disabled={disabled}
            key={item}
            onClick={() => {
              if (!isActive) onPageChange(item);
            }}
            type="button"
          >
            {item}
          </button>
        );
      })}

      <button
        aria-label="Próxima página"
        className={cn(segmentClass, buttonClass, inactiveClass)}
        disabled={disabled || !canAdvance}
        onClick={() => onPageChange(safeCurrentPage + 1)}
        type="button"
      >
        <ChevronRight className="size-4" />
      </button>
    </div>
  );
}
