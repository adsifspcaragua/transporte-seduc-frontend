"use client";

import type { ChangeEvent } from "react";
import { useCachedQuery } from "@/hooks/use-cached-query";
import {
  studentReferenceQuery,
  studentSearchQuery,
} from "@/services/api/page-queries";
import {
  ReferenceSelect,
  useReferenceSearch,
} from "./TransporteReferenceField";
import type { TransporteField } from "./transporteConfig";

export function TransporteEstudanteField(props: {
  field: TransporteField;
  value: string;
  disabled?: boolean;
  error?: string;
  onChange: (event: ChangeEvent<HTMLSelectElement | HTMLInputElement>) => void;
}) {
  const search = useReferenceSearch();
  const result = useCachedQuery(
    studentSearchQuery,
    search.query.text,
    search.query.page,
  );
  const options = (result.data?.data ?? []).map((student) => ({
    value: String(student.id),
    label: [
      student.name,
      student.instituicao?.name ?? student.instituicao_name,
      student.course,
      student.situacao,
    ]
      .filter(Boolean)
      .join(" — "),
  }));
  const absent =
    props.value && !options.some((option) => option.value === props.value);
  const selected = useCachedQuery(
    studentReferenceQuery,
    absent ? props.value : "",
  );

  return (
    <ReferenceSelect
      {...props}
      options={options}
      selected={
        selected.data
          ? { value: String(selected.data.id), label: selected.data.name }
          : undefined
      }
      fetching={result.isLoading || result.isFetching}
      failed={Boolean(result.error)}
      refresh={() => void result.refresh()}
      search={search}
      meta={result.data?.meta}
    />
  );
}
