"use client";

import axios from "axios";
import {
  ChevronDown,
  Download,
  ExternalLink,
  Eye,
  FileText,
  GraduationCap,
  IdCard,
  KeyRound,
  MessageSquareText,
  Pencil,
  Trash2,
} from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/buttons";
import { QueryFeedback } from "@/components/feedback/QueryFeedback";
import { SearchInput } from "@/components/form/inputs";
import { Skeleton } from "@/components/loading";
import {
  Modal,
  ModalSection,
  ModalSectionContent,
  ModalSectionHeader,
} from "@/components/modal";
import {
  DataTable,
  type DataTableColumn,
  TableActionButton,
} from "@/components/table";
import { StudentsEditModal } from "@/components/ui/estudantes/StudentsEditModal";
import { StudentsExportDropdown } from "@/components/ui/estudantes/StudentsExportDropdown";
import {
  EMPTY_STUDENT_FILTERS,
  type StudentFilterOption,
  type StudentFilters,
  StudentsFilterDropdown,
} from "@/components/ui/estudantes/StudentsFilterDropdown";
import {
  getPortalAccessCreatedMessage,
  getPortalAccessState,
} from "@/components/ui/estudantes/studentAccountPresentation";
import { FilterBar } from "@/components/ui/layout/FilterBar";
import { PageHeader } from "@/components/ui/layout/PageHeader";
import { useAuthz } from "@/hooks/use-authz";
import { useCachedQuery } from "@/hooks/use-cached-query";
import { estudanteService } from "@/services/api/modules/estudante";
import {
  studentOptionsQuery,
  studentsQuery,
} from "@/services/api/page-queries";
import { getQuerySessionVersion } from "@/services/api/query-cache";
import type {
  ContaEstudanteCriada,
  Estudante,
  PaginatedEstudantes,
  UpdateEstudantePayload,
} from "@/types/estudante";
import type { Curso, Instituicao, Linha } from "@/types/inscricao";
import { formatCep } from "@/utils/cep";
import { cn } from "@/utils/cn";
import { formatCpf } from "@/utils/cpf";
import { formatPhone } from "@/utils/phone";

type ApiErrorPayload = {
  message?: string;
};

type StudentsPaginationMeta = NonNullable<PaginatedEstudantes["meta"]>;

type DetailsSectionProps = {
  children: ReactNode;
  icon: ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  subtitle: string;
  title: string;
};

const DEFAULT_STUDENTS_PAGINATION_META: StudentsPaginationMeta = {
  current_page: 1,
  from: null,
  last_page: 1,
  per_page: 10,
  to: null,
  total: 0,
};

const STUDENTS_TABLE_GRID_CLASS =
  "md:grid-cols-[1.35fr_1fr_0.85fr_0.6fr_0.55fr_0.7fr]";

const STUDENTS_TABLE_COLUMNS: DataTableColumn[] = [
  { key: "name", label: "Nome / Email" },
  { key: "course", label: "Curso / Semestre" },
  { key: "institution", label: "Instituição" },
  { key: "status", label: "Resultado / situação" },
  { key: "line", label: "Linha" },
  { key: "actions", label: "Ações" },
];

const FILTER_LABEL_CLASS =
  "mb-1.5 block text-xs font-bold text-content-secondary";

const SEMESTER_FILTER_OPTIONS: StudentFilterOption[] = Array.from(
  { length: 12 },
  (_, index) => {
    const semester = String(index + 1);

    return {
      label: `${semester}º semestre`,
      value: semester,
    };
  },
);

const WEEKDAY_LABELS: Record<string, string> = {
  "0": "Dom",
  "1": "Seg",
  "2": "Ter",
  "3": "Qua",
  "4": "Qui",
  "5": "Sex",
  "6": "Sáb",
};

function getLineLabel(
  estudante: Estudante,
  lineNamesById?: Map<number, string>,
) {
  if (!estudante.linha_id) return "Sem linha";

  return lineNamesById?.get(estudante.linha_id) ?? "Linha não cadastrada";
}

function getInstitutionLabel(
  estudante: Estudante,
  institutionNamesById: Map<number, string>,
) {
  const institutionName =
    estudante.instituicao?.name ??
    estudante.institution?.name ??
    estudante.instituicao_name ??
    estudante.institution_name;

  if (institutionName) return institutionName;

  if (estudante.instituicao_id) {
    return (
      institutionNamesById.get(estudante.instituicao_id) ??
      "Instituição não carregada"
    );
  }

  return "Instituição não informada";
}

function getCourseLabel(estudante: Estudante) {
  return estudante.course?.trim() || "Curso não informado";
}

function getSemesterLabel(estudante: Estudante) {
  if (!estudante.semester?.trim()) return "Semestre não informado";

  return `${estudante.semester}º semestre`;
}

function formatDateLabel(value?: string | null) {
  if (!value) return "Não informado";

  const [datePart] = value.split("T");
  const [year, month, day] = datePart.split("-");

  if (year && month && day) return `${day}/${month}/${year}`;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("pt-BR").format(date);
}

function formatCpfLabel(value?: string | null) {
  if (!value) return "Não informado";

  return formatCpf(value, { eager: false }) || "Não informado";
}

function formatCepLabel(value?: string | null) {
  if (!value) return "Não informado";

  return formatCep(value, { eager: false }) || "Não informado";
}

function formatPhoneLabel(value?: string | null) {
  if (!value) return "Não informado";

  return formatPhone(value, { eager: false }) || "Não informado";
}

function getAddressLabel({
  address,
  cep,
  city,
  complement,
  neighborhood,
  number,
}: Pick<
  Estudante,
  "address" | "cep" | "city" | "complement" | "neighborhood" | "number"
>) {
  const streetLine = [address, number].filter(Boolean).join(", ");
  const cityLine = [neighborhood, city].filter(Boolean).join(", ");
  const cepLine = cep ? `CEP ${formatCepLabel(cep)}` : "";

  return [streetLine, complement, cityLine, cepLine]
    .filter(Boolean)
    .join(" - ");
}

function formatBoolean(value?: boolean | number | string | null) {
  if (value === null || value === undefined || value === "") {
    return "Não informado";
  }

  if (value === true || value === 1 || value === "1") return "Sim";
  if (value === false || value === 0 || value === "0") return "Não";

  return String(value);
}

function normalizeDayValue(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }

  if (typeof value !== "string") return "";

  const normalizedValue = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

  const weekdayByLabel: Record<string, string> = {
    dom: "0",
    domingo: "0",
    qua: "3",
    quarta: "3",
    "quarta-feira": "3",
    qui: "4",
    quinta: "4",
    "quinta-feira": "4",
    sab: "6",
    sabado: "6",
    seg: "1",
    segunda: "1",
    "segunda-feira": "1",
    sex: "5",
    sexta: "5",
    "sexta-feira": "5",
    ter: "2",
    terca: "2",
    "terca-feira": "2",
  };

  return weekdayByLabel[normalizedValue] ?? normalizedValue;
}

function normalizeDaysOfWeek(value: Estudante["days_of_week"]) {
  if (!value) return [];

  if (typeof value === "string") {
    try {
      const parsedValue = JSON.parse(value);

      if (Array.isArray(parsedValue)) {
        return normalizeDaysOfWeek(parsedValue as Estudante["days_of_week"]);
      }
    } catch {
      return value
        .split(",")
        .map((day) => normalizeDayValue(day))
        .filter(Boolean);
    }
  }

  if (!Array.isArray(value)) return [];

  return value
    .map((day) => {
      if (day && typeof day === "object") {
        return normalizeDayValue(day.value ?? day.day ?? day.id);
      }

      return normalizeDayValue(day);
    })
    .filter(Boolean);
}

function getDaysOfWeekLabel(value: Estudante["days_of_week"]) {
  const days = normalizeDaysOfWeek(value);

  if (days.length === 0) return "Não informado";

  return days.map((day) => WEEKDAY_LABELS[day] ?? day).join(", ");
}

function getShiftLabel(value?: number | null) {
  // Mesmos valores do cadastro e da edição: o backend aceita só 1 e 2.
  const labels: Record<number, string> = {
    1: "Matutino",
    2: "Noturno",
  };

  if (!value) return "Não informado";

  return labels[value] ?? String(value);
}

function getSemesterFilterValue(semester?: string | null) {
  return semester?.match(/\d+/)?.[0] ?? "";
}

function getStatusLabel(status: string | null) {
  if (!status?.trim()) return "Sem resultado";

  const normalizedStatus = normalizeFilterText(status);

  if (
    normalizedStatus.includes("lista") ||
    normalizedStatus.includes("espera") ||
    normalizedStatus.includes("pendente") ||
    normalizedStatus.includes("analise") ||
    normalizedStatus.includes("incompleto")
  ) {
    return "Lista de espera";
  }

  if (
    normalizedStatus.includes("reprov") ||
    normalizedStatus.includes("rejeit") ||
    normalizedStatus.includes("recus")
  ) {
    return "Recusado";
  }

  if (normalizedStatus.includes("aprov")) {
    return "Aprovado";
  }

  return status
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\p{L}/u, (letter) => letter.toUpperCase());
}

function getStatusBadgeClass(status: string | null) {
  const normalizedStatus = normalizeFilterText(status ?? "");

  if (normalizedStatus.includes("aprov")) {
    return "bg-approve-default/10 text-approve-default";
  }

  if (
    normalizedStatus.includes("reprov") ||
    normalizedStatus.includes("rejeit")
  ) {
    return "bg-danger-600/10 text-danger-600";
  }

  return "bg-amber-100 text-amber-700";
}

function getSituacaoLabel(situacao: string | null) {
  if (!situacao?.trim()) return "Não informada";

  return normalizeFilterText(situacao).includes("inativ") ? "Inativo" : "Ativo";
}

function getSituacaoBadgeClass(situacao: string | null) {
  return normalizeFilterText(situacao ?? "").includes("inativ")
    ? "bg-slate-100 text-slate-600"
    : "bg-approve-default/10 text-approve-default";
}

function normalizeFilterText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function getStudentStatusFilterValue(status: string | null) {
  if (!status) return "";

  const normalizedStatus = normalizeFilterText(status);

  if (
    normalizedStatus.includes("lista") ||
    normalizedStatus.includes("espera") ||
    normalizedStatus.includes("pendente") ||
    normalizedStatus.includes("analise") ||
    normalizedStatus.includes("incompleto")
  ) {
    return "lista_espera";
  }

  if (normalizedStatus.includes("aprov")) {
    return "aprovado";
  }

  if (
    normalizedStatus.includes("reprov") ||
    normalizedStatus.includes("rejeit") ||
    normalizedStatus.includes("recus")
  ) {
    return "recusado";
  }

  return normalizedStatus.replace(/\s+/g, "_");
}

function getStudentSituacaoFilterValue(situacao: string | null) {
  return normalizeFilterText(situacao ?? "").includes("inativ")
    ? "inativo"
    : "ativo";
}

function getStudentsListErrorMessage(error: unknown) {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    if (error.response?.status === 403) {
      return "Você não tem permissão para visualizar os estudantes.";
    }

    if (error.response?.status === 401) {
      return "Sua sessão expirou. Faça login novamente.";
    }

    return (
      error.response?.data?.message ??
      "Não foi possível carregar os estudantes."
    );
  }

  return "Não foi possível carregar os estudantes.";
}

function DetailItem({
  className,
  label,
  value,
}: {
  className?: string;
  label: string;
  value?: ReactNode;
}) {
  const hasValue = value !== null && value !== undefined && value !== "";

  return (
    <div className={className}>
      <dt className="text-[11px] font-bold uppercase text-brand-600">
        {label}
      </dt>
      <dd className="mt-1 text-sm font-medium text-slate-800">
        {hasValue ? value : "Não informado"}
      </dd>
    </div>
  );
}

function StatusBadge({ status }: { status: string | null }) {
  return (
    <span
      className={cn(
        "inline-flex w-fit rounded-md px-2 py-1 text-xs font-bold",
        getStatusBadgeClass(status),
      )}
    >
      {getStatusLabel(status)}
    </span>
  );
}

function SituacaoBadge({ situacao }: { situacao: string | null }) {
  return (
    <span
      className={cn(
        "inline-flex w-fit rounded-md px-2 py-1 text-xs font-bold",
        getSituacaoBadgeClass(situacao),
      )}
    >
      {getSituacaoLabel(situacao)}
    </span>
  );
}

function DetailsSection({
  children,
  icon,
  isOpen,
  onToggle,
  subtitle,
  title,
}: DetailsSectionProps) {
  return (
    <ModalSection className="border-brand-600/15 bg-white">
      <ModalSectionHeader className="p-0">
        <button
          aria-expanded={isOpen}
          className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-brand-600/[0.03] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-600"
          onClick={onToggle}
          type="button"
        >
          <span className="flex min-w-0 items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-700 [&>svg]:size-5">
              {icon}
            </span>
            <span className="min-w-0">
              <span className="block text-base font-bold text-brand-700">
                {title}
              </span>
              <span className="mt-0.5 block text-sm font-medium text-content-muted">
                {subtitle}
              </span>
            </span>
          </span>
          <ChevronDown
            className={cn(
              "size-5 shrink-0 text-brand-700 transition-transform",
              isOpen && "rotate-180",
            )}
          />
        </button>
      </ModalSectionHeader>

      {isOpen && <ModalSectionContent>{children}</ModalSectionContent>}
    </ModalSection>
  );
}

function DetailGroup({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <h3 className="text-xs font-bold uppercase text-brand-600">{title}</h3>
        <span className="h-px flex-1 bg-border-subtle" />
      </div>
      {children}
    </div>
  );
}

function getStudentDeleteErrorMessage(error: unknown) {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    if (error.response?.status === 403) {
      return "Você não tem permissão para deletar este estudante.";
    }

    if (error.response?.status === 404) {
      return "Este estudante não foi encontrado.";
    }

    return (
      error.response?.data?.message ?? "Não foi possível deletar o estudante."
    );
  }

  return "Não foi possível deletar o estudante.";
}

function getStudentAccountErrorMessage(error: unknown) {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    if (error.response?.status === 403) {
      return "Você não tem permissão para criar o acesso deste estudante.";
    }

    // 409 e 422 trazem o motivo exato (conta já existe, e-mail em uso,
    // benefício inativo).
    return (
      error.response?.data?.message ??
      "Não foi possível criar o acesso ao portal."
    );
  }

  return "Não foi possível criar o acesso ao portal.";
}

function getStudentUpdateErrorMessage(error: unknown) {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    if (error.response?.status === 403) {
      return "Você não tem permissão para editar este estudante.";
    }

    if (error.response?.status === 404) {
      return "Este estudante não foi encontrado.";
    }

    if (error.response?.status === 422) {
      return (
        error.response?.data?.message ??
        "Confira os dados informados antes de salvar."
      );
    }

    return (
      error.response?.data?.message ?? "Não foi possível atualizar o estudante."
    );
  }

  return "Não foi possível atualizar o estudante.";
}

function buildInstitutionOptions(instituicoes: Instituicao[]) {
  return instituicoes
    .map((instituicao) => ({
      label: instituicao.name,
      value: String(instituicao.id),
    }))
    .sort((firstOption, secondOption) =>
      firstOption.label.localeCompare(secondOption.label, "pt-BR", {
        numeric: true,
      }),
    );
}

function buildCourseOptions(cursos: Curso[]) {
  return cursos
    .map((curso) => ({
      label: curso.name,
      value: curso.name,
    }))
    .sort((firstOption, secondOption) =>
      firstOption.label.localeCompare(secondOption.label, "pt-BR", {
        numeric: true,
      }),
    );
}

function buildLineOptions(linhas: Linha[]) {
  return linhas
    .map((linha) => ({
      label: linha.name,
      value: String(linha.id),
    }))
    .sort((firstOption, secondOption) =>
      firstOption.label.localeCompare(secondOption.label, "pt-BR", {
        numeric: true,
      }),
    );
}

function hasStudentMatchingFilters(
  student: Estudante,
  filters: StudentFilters,
) {
  const studentStatus = getStudentStatusFilterValue(student.status);
  const studentSituacao = getStudentSituacaoFilterValue(student.situacao);
  const institutionId = student.instituicao_id
    ? String(student.instituicao_id)
    : "";
  const lineId = student.linha_id ? String(student.linha_id) : "";
  const courseValue = student.course?.trim() ?? "";
  const semesterValue = getSemesterFilterValue(student.semester);

  const matchesStatus =
    filters.statuses.length === 0 || filters.statuses.includes(studentStatus);
  const matchesSituacao =
    filters.situacoes.length === 0 ||
    filters.situacoes.includes(studentSituacao);
  const matchesInstitution =
    filters.institutionIds.length === 0 ||
    filters.institutionIds.includes(institutionId);
  const matchesLine =
    filters.lineIds.length === 0 || filters.lineIds.includes(lineId);
  const matchesCourse =
    filters.courseValues.length === 0 ||
    filters.courseValues.includes(courseValue);
  const matchesSemester =
    filters.semesterValues.length === 0 ||
    filters.semesterValues.includes(semesterValue);

  return (
    matchesStatus &&
    matchesSituacao &&
    matchesInstitution &&
    matchesLine &&
    matchesCourse &&
    matchesSemester
  );
}

function StudentsTableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div>
      {Array.from({ length: rows }, (_, index) => (
        <article
          className="grid gap-3 border-b border-brand-600/15 px-5 py-3 last:border-b-0 md:min-h-16 md:grid-cols-[1.35fr_1fr_0.85fr_0.6fr_0.55fr_0.7fr] md:items-center"
          key={index.toString()}
        >
          <div>
            <Skeleton className="h-4 w-52 max-w-full rounded-full bg-skeleton" />
            <Skeleton className="mt-2 h-3 w-40 max-w-full rounded-full bg-skeleton" />
          </div>
          <div>
            <Skeleton className="h-4 w-36 max-w-full rounded-full bg-skeleton" />
            <Skeleton className="mt-2 h-3 w-28 max-w-full rounded-full bg-skeleton" />
          </div>
          <Skeleton className="h-7 w-28 rounded bg-skeleton" />
          <Skeleton className="h-7 w-20 rounded bg-skeleton" />
          <Skeleton className="h-3 w-16 rounded-full bg-skeleton" />
          <div className="flex items-center gap-2">
            <Skeleton className="size-8 rounded-md bg-skeleton" />
            <Skeleton className="size-8 rounded-md bg-skeleton" />
            <Skeleton className="size-8 rounded-md bg-skeleton" />
          </div>
        </article>
      ))}
    </div>
  );
}

export function StudentsWorkspace({
  initialStudentId,
}: {
  initialStudentId?: number;
}) {
  const { can } = useAuthz();
  const canEdit = can("estudantes.write");
  const canDelete = can("estudantes.delete");
  const [deleteLoadingId, setDeleteLoadingId] = useState<number | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const optionsResult = useCachedQuery(studentOptionsQuery);
  const cursos = optionsResult.data?.cursos ?? [];
  const instituicoes = optionsResult.data?.instituicoes ?? [];
  const linhas = optionsResult.data?.linhas ?? [];
  const [deleteError, setDeleteError] = useState("");
  const [editError, setEditError] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<Estudante | null>(
    null,
  );
  const [studentLinkError, setStudentLinkError] = useState("");
  useEffect(() => {
    if (!initialStudentId || !can("estudantes.view")) return;
    const session = getQuerySessionVersion();
    estudanteService
      .detail(initialStudentId)
      .then((student) => {
        if (session === getQuerySessionVersion()) setSelectedStudent(student);
      })
      .catch(() => {
        if (session === getQuerySessionVersion())
          setStudentLinkError("Não foi possível abrir o cadastro solicitado.");
      });
  }, [initialStudentId, can]);
  const [studentToEdit, setStudentToEdit] = useState<Estudante | null>(null);
  const [studentToDelete, setStudentToDelete] = useState<Estudante | null>(
    null,
  );
  const [filters, setFilters] = useState<StudentFilters>(EMPTY_STUDENT_FILTERS);
  const [page, setPage] = useState(() => {
    const cached = studentsQuery.getLatestArgs();
    return cached?.[2] ? 1 : (cached?.[0] ?? 1);
  });
  const [perPage, setPerPage] = useState(
    () => studentsQuery.getLatestArgs()?.[1] ?? 10,
  );
  const [query, setQuery] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  useEffect(() => {
    const value = query.trim();
    if (value === searchTerm) return;
    const timeout = window.setTimeout(() => {
      setSearchTerm(value);
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [query, searchTerm]);
  const listArgs: [number, number, string?] = searchTerm
    ? [page, perPage, searchTerm]
    : [page, perPage];
  const studentsResult = useCachedQuery(studentsQuery, ...listArgs);
  const students = studentsResult.data?.data ?? [];
  const paginationMeta =
    studentsResult.data?.meta ?? DEFAULT_STUDENTS_PAGINATION_META;
  const studentsLoading = studentsResult.isLoading;
  const studentsError = studentsResult.error
    ? getStudentsListErrorMessage(studentsResult.error)
    : "";
  const loadStudents = studentsResult.refresh;

  const institutionNamesById = useMemo(
    () =>
      new Map(
        instituicoes.map((instituicao) => [instituicao.id, instituicao.name]),
      ),
    [instituicoes],
  );

  const lineNamesById = useMemo(
    () => new Map(linhas.map((linha) => [linha.id, linha.name])),
    [linhas],
  );

  const filteredStudents = useMemo(
    () =>
      students.filter((student) => hasStudentMatchingFilters(student, filters)),
    [students, filters],
  );

  const institutionOptions = useMemo(
    () => buildInstitutionOptions(instituicoes),
    [instituicoes],
  );

  const courseOptions = useMemo(() => buildCourseOptions(cursos), [cursos]);

  const lineOptions = useMemo(() => buildLineOptions(linhas), [linhas]);

  function openDeleteModal(student: Estudante) {
    setDeleteError("");
    setStudentToDelete(student);
  }

  function openEditModal(student: Estudante) {
    setEditError("");
    setStudentToEdit(student);
  }

  function closeEditModal() {
    if (editLoading) return;

    setEditError("");
    setStudentToEdit(null);
  }

  function closeDeleteModal() {
    if (deleteLoadingId) return;

    setDeleteError("");
    setStudentToDelete(null);
  }

  async function handleConfirmDelete() {
    const sessionVersion = getQuerySessionVersion();
    if (!studentToDelete) return;

    try {
      setDeleteError("");
      setDeleteLoadingId(studentToDelete.id);
      await estudanteService.remove(studentToDelete.id);
      if (sessionVersion !== getQuerySessionVersion()) return;
      studentsQuery.updateData(
        sessionVersion,
        (current) => ({
          ...current,
          data: current.data.filter(
            (student) => student.id !== studentToDelete.id,
          ),
        }),
        ...listArgs,
      );
      await loadStudents();
      setStudentToDelete(null);
    } catch (error) {
      setDeleteError(getStudentDeleteErrorMessage(error));
    } finally {
      setDeleteLoadingId(null);
    }
  }

  async function handleSaveStudent(payload: UpdateEstudantePayload) {
    const sessionVersion = getQuerySessionVersion();
    if (!studentToEdit) return;

    try {
      setEditError("");
      setEditLoading(true);

      const updatedStudent = await estudanteService.update(
        studentToEdit.id,
        payload,
      );
      if (sessionVersion !== getQuerySessionVersion()) return;
      studentsQuery.updateData(
        sessionVersion,
        (current) => ({
          ...current,
          data: current.data.map((student) =>
            student.id === updatedStudent.id ? updatedStudent : student,
          ),
        }),
        ...listArgs,
      );

      await loadStudents();
      setStudentToEdit(null);
    } catch (error) {
      setEditError(getStudentUpdateErrorMessage(error));
    } finally {
      setEditLoading(false);
    }
  }

  async function handleCreateAccess(student: Estudante) {
    const sessionVersion = getQuerySessionVersion();
    const conta = await estudanteService.createAccount(student.id);
    if (sessionVersion !== getQuerySessionVersion()) return conta;

    const withAccess = (current: Estudante) =>
      current.id === student.id
        ? { ...current, user_id: conta.user_id }
        : current;
    setSelectedStudent((current) => (current ? withAccess(current) : current));
    studentsQuery.updateData(
      sessionVersion,
      (current) => ({ ...current, data: current.data.map(withAccess) }),
      ...listArgs,
    );

    return conta;
  }

  function handlePerPageChange(nextPerPage: number) {
    setPerPage(nextPerPage);
    setPage(1);
  }

  return (
    <>
      <div className="mb-6">
        <PageHeader
          title="Estudantes"
          description="Consulte cadastros, acompanhe a situação dos estudantes e gerencie seus vínculos com as linhas."
          actions={<StudentsExportDropdown />}
        />
      </div>
      {studentLinkError && (
        <p role="alert" className="mb-4 text-sm text-danger-600">
          {studentLinkError}
        </p>
      )}

      <QueryFeedback
        loading={optionsResult.isLoading}
        error={
          optionsResult.error
            ? "Não foi possível carregar as opções dos filtros."
            : undefined
        }
        onRetry={() => void optionsResult.refresh()}
      />
      <FilterBar className="mb-6">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 max-w-md flex-[2_1_20rem]">
            <span className={FILTER_LABEL_CLASS}>Buscar</span>
            <SearchInput
              aria-label="Buscar estudantes"
              maxLength={100}
              onClear={() => setQuery("")}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Nome, curso ou instituição"
              value={query}
            />
          </div>

          <StudentsFilterDropdown
            courseOptions={courseOptions}
            filters={filters}
            institutionOptions={institutionOptions}
            labelClassName={FILTER_LABEL_CLASS}
            lineOptions={lineOptions}
            onFiltersChange={(nextFilters) => {
              setFilters(nextFilters);
              setPage(1);
            }}
            semesterOptions={SEMESTER_FILTER_OPTIONS}
          />
        </div>
      </FilterBar>

      <DataTable
        columns={STUDENTS_TABLE_COLUMNS}
        data={filteredStudents}
        emptyMessage="Nenhum estudante encontrado."
        errorMessage={studentsError}
        errorTitle="Não foi possível carregar os estudantes"
        getRowKey={(student) => student.id}
        gridClassName={STUDENTS_TABLE_GRID_CLASS}
        loading={studentsLoading}
        fetching={studentsResult.isFetching}
        onRetry={() => void loadStudents()}
        pagination={{
          currentPage: page,
          disabled: studentsLoading || Boolean(studentsError),
          from: paginationMeta.from,
          lastPage: paginationMeta.last_page,
          onPageChange: setPage,
          onPerPageChange: handlePerPageChange,
          perPage,
          to: paginationMeta.to,
          total: paginationMeta.total,
        }}
        renderRow={(student) => (
          <article className="grid gap-3 border-b border-brand-600/15 px-5 py-3 last:border-b-0 md:min-h-16 md:grid-cols-[1.35fr_1fr_0.85fr_0.6fr_0.55fr_0.7fr] md:items-center">
            <div>
              <h3 className="text-sm font-semibold text-slate-950">
                {student.name}
              </h3>
              <p className="text-xs text-slate-600">
                {student.email ?? "Email não informado"}
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-950">
                {getCourseLabel(student)}
              </p>
              <p className="text-xs text-slate-600">
                {getSemesterLabel(student)}
              </p>
            </div>
            <div>
              <span className="inline-flex rounded bg-brand-600 px-2 py-1 text-xs font-semibold text-white">
                {getInstitutionLabel(student, institutionNamesById)}
              </span>
            </div>
            <div>
              <div className="flex flex-col items-start gap-1">
                <StatusBadge status={student.status} />
                <SituacaoBadge situacao={student.situacao} />
                {student.recadastro_pendente && (
                  <span className="text-xs font-medium text-red-700">
                    Recadastro {student.recadastro_pendente.referencia ?? ""}{" "}
                    pendente
                  </span>
                )}
              </div>
            </div>
            <p className="text-xs font-medium text-slate-600">
              {getLineLabel(student, lineNamesById)}
            </p>
            <div className="flex items-center gap-2">
              <TableActionButton
                ariaLabel={`Visualizar ${student.name}`}
                icon={<Eye />}
                onClick={() => setSelectedStudent(student)}
                tooltip="Visualizar estudante"
                variant="ghost"
              />
              {canEdit && (
                <TableActionButton
                  ariaLabel={`Editar ${student.name}`}
                  icon={<Pencil />}
                  onClick={() => openEditModal(student)}
                  tooltip="Editar estudante"
                  variant="ghost"
                />
              )}
              {canDelete && (
                <TableActionButton
                  ariaLabel={`Deletar ${student.name}`}
                  icon={<Trash2 />}
                  loading={deleteLoadingId === student.id}
                  onClick={() => openDeleteModal(student)}
                  tooltip="Deletar estudante"
                  variant="danger"
                />
              )}
            </div>
          </article>
        )}
        skeleton={<StudentsTableSkeleton />}
      />

      <StudentDetailsModal
        canCreateAccess={canEdit}
        institutionNamesById={institutionNamesById}
        lineNamesById={lineNamesById}
        onClose={() => setSelectedStudent(null)}
        onCreateAccess={handleCreateAccess}
        open={Boolean(selectedStudent)}
        student={selectedStudent}
      />

      <StudentsEditModal
        error={editError}
        loading={editLoading}
        onClose={closeEditModal}
        onSave={handleSaveStudent}
        open={Boolean(studentToEdit)}
        student={studentToEdit}
      />

      <Modal
        cancelLabel="Cancelar"
        contentClassName="space-y-3"
        onClose={closeDeleteModal}
        onSave={handleConfirmDelete}
        open={Boolean(studentToDelete)}
        saveLabel="Deletar estudante"
        saveLoading={Boolean(
          studentToDelete && deleteLoadingId === studentToDelete.id,
        )}
        saveVariant="danger"
        title="Confirmar exclusão"
      >
        <p className="text-sm font-medium text-slate-900">
          Deseja deletar o cadastro de {studentToDelete?.name}?
        </p>
        <p className="text-sm text-slate-600">
          Essa ação não pode ser desfeita.
        </p>
        {deleteError && (
          <p className="rounded-md bg-danger-600/10 px-3 py-2 text-sm font-medium text-danger-600">
            {deleteError}
          </p>
        )}
      </Modal>
    </>
  );
}

// `rel` é `noopener` e não `noreferrer` de propósito: a rota do documento
// identifica a responsável pela sessão, e o Sanctum só a carrega quando reconhece
// a requisição como vinda do frontend — checagem que depende do Referer, que
// `noreferrer` removeria. Mesmo motivo do link equivalente em SolicitacoesWorkspace.
function StudentDocumentLink({
  children,
  download,
  href,
  icon,
}: {
  children: string;
  download?: boolean;
  href: string;
  icon: ReactNode;
}) {
  return (
    <a
      className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-brand-600/20 bg-surface-primary px-3 text-sm font-semibold text-brand-600 shadow-sm transition-colors hover:bg-brand-600/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
      download={download}
      href={href}
      rel="noopener"
      target={download ? undefined : "_blank"}
    >
      <span className="[&>svg]:size-4">{icon}</span>
      {children}
    </a>
  );
}

function StudentPortalAccess({
  canCreate,
  onCreate,
  student,
}: {
  canCreate: boolean;
  onCreate: (student: Estudante) => Promise<ContaEstudanteCriada>;
  student: Estudante;
}) {
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const state = getPortalAccessState(student, canCreate);

  // Cada ficha começa sem a confirmação e sem os avisos da anterior.
  // biome-ignore lint/correctness/useExhaustiveDependencies: reinicia ao trocar de estudante
  useEffect(() => {
    setConfirming(false);
    setError("");
    setSuccess("");
  }, [student.id]);

  async function handleCreate() {
    try {
      setLoading(true);
      setError("");
      const conta = await onCreate(student);
      setConfirming(false);
      setSuccess(
        getPortalAccessCreatedMessage(student.email, conta.convite_enviado),
      );
    } catch (createError) {
      setError(getStudentAccountErrorMessage(createError));
    } finally {
      setLoading(false);
    }
  }

  const messages: Record<typeof state, string> = {
    "com-acesso":
      'O estudante já tem a conta do portal e entra com o CPF e a senha. Se ainda não definiu a senha ou a esqueceu, ele usa "Esqueci minha senha" na entrada do Portal do Estudante.',
    inativo: "Só estudantes com o benefício ativo recebem acesso ao portal.",
    "sem-email":
      "Cadastre o e-mail do estudante para criar o acesso: o link para definir a senha vai para esse e-mail.",
    "pode-criar":
      "O estudante ainda não tem acesso ao portal, onde consulta o transporte e registra a presença.",
    "sem-permissao": "O estudante ainda não tem acesso ao portal.",
  };

  return (
    <div className="space-y-3">
      {success ? (
        <output className="block rounded-md bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800">
          {success}
        </output>
      ) : (
        <p className="text-sm text-slate-700">{messages[state]}</p>
      )}

      {state === "pode-criar" && !confirming && (
        <Button
          fullWidth={false}
          leftIcon={<KeyRound />}
          onClick={() => {
            setError("");
            setConfirming(true);
          }}
          size="sm"
          variant="primary"
        >
          Criar acesso ao portal
        </Button>
      )}

      {state === "pode-criar" && confirming && (
        <div className="space-y-3 rounded-md border border-brand-600/20 bg-white p-3">
          <p className="text-sm text-slate-700">
            O link para o estudante definir a senha será enviado para{" "}
            <strong className="break-all">{student.email}</strong>. Confira se o
            e-mail está certo antes de continuar.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              fullWidth={false}
              loading={loading}
              onClick={() => void handleCreate()}
              size="sm"
              variant="primary"
            >
              Criar e enviar o link
            </Button>
            <Button
              disabled={loading}
              fullWidth={false}
              onClick={() => setConfirming(false)}
              size="sm"
              variant="secondary"
            >
              Cancelar
            </Button>
          </div>
        </div>
      )}

      {error && (
        <p
          className="rounded-md bg-danger-600/10 px-3 py-2 text-sm font-medium text-danger-600"
          role="alert"
        >
          {error}
        </p>
      )}
    </div>
  );
}

function StudentDetailsModal({
  canCreateAccess,
  institutionNamesById,
  lineNamesById,
  onClose,
  onCreateAccess,
  open,
  student,
}: {
  canCreateAccess: boolean;
  institutionNamesById: Map<number, string>;
  lineNamesById: Map<number, string>;
  onClose: () => void;
  onCreateAccess: (student: Estudante) => Promise<ContaEstudanteCriada>;
  open: boolean;
  student: Estudante | null;
}) {
  const [openSections, setOpenSections] = useState({
    academic: true,
    documents: true,
    notes: true,
    personal: true,
  });

  useEffect(() => {
    if (!open) return;

    setOpenSections({
      academic: true,
      documents: true,
      notes: true,
      personal: true,
    });
  }, [open]);

  function toggleSection(section: keyof typeof openSections) {
    setOpenSections((current) => ({
      ...current,
      [section]: !current[section],
    }));
  }

  return (
    <Modal
      cancelLabel="Fechar"
      className="max-w-4xl"
      contentClassName="space-y-4 bg-slate-50/80"
      hideSave
      onClose={onClose}
      open={open}
      title="Detalhes do estudante"
    >
      {student && (
        <>
          <DetailsSection
            icon={<IdCard />}
            isOpen={openSections.personal}
            onToggle={() => toggleSection("personal")}
            subtitle="Dados básicos, contato e endereço principal."
            title="Dados pessoais"
          >
            <div className="space-y-7">
              <DetailGroup title="Identificação">
                <dl className="grid gap-x-6 gap-y-4 md:grid-cols-12">
                  <DetailItem
                    className="md:col-span-4"
                    label="Nome completo"
                    value={student.name}
                  />
                  <DetailItem
                    className="md:col-span-2"
                    label="Data de nascimento"
                    value={formatDateLabel(student.birth_date)}
                  />
                  <DetailItem
                    className="md:col-span-3"
                    label="Resultado"
                    value={<StatusBadge status={student.status} />}
                  />
                  <DetailItem
                    className="md:col-span-3"
                    label="Situação do benefício"
                    value={
                      <span className="flex flex-col items-start gap-1">
                        <SituacaoBadge situacao={student.situacao} />
                        {student.recadastro_pendente && (
                          <span className="text-xs font-medium text-red-700">
                            Inativo até concluir o recadastro{" "}
                            {student.recadastro_pendente.referencia ?? ""}
                          </span>
                        )}
                      </span>
                    }
                  />
                  <DetailItem
                    className="md:col-span-6"
                    label="CPF"
                    value={formatCpfLabel(student.cpf)}
                  />
                  <DetailItem
                    className="md:col-span-6"
                    label="RG"
                    value={student.rg}
                  />
                </dl>
              </DetailGroup>

              <DetailGroup title="Filiação">
                <dl className="grid gap-x-6 gap-y-4 md:grid-cols-12">
                  <DetailItem
                    className="md:col-span-6"
                    label="Nome da mãe"
                    value={student.mother_name}
                  />
                  <DetailItem
                    className="md:col-span-6"
                    label="Nome do pai"
                    value={student.father_name}
                  />
                </dl>
              </DetailGroup>

              <DetailGroup title="Endereço">
                <dl className="grid gap-x-6 gap-y-4 md:grid-cols-12">
                  <DetailItem
                    className="md:col-span-3"
                    label="CEP"
                    value={formatCepLabel(student.cep)}
                  />
                  <DetailItem
                    className="md:col-span-4"
                    label="Cidade"
                    value={student.city}
                  />
                  <DetailItem
                    className="md:col-span-5"
                    label="Bairro"
                    value={student.neighborhood}
                  />
                  <DetailItem
                    className="md:col-span-5"
                    label="Logradouro"
                    value={student.address}
                  />
                  <DetailItem
                    className="md:col-span-2"
                    label="Número"
                    value={student.number}
                  />
                  <DetailItem
                    className="md:col-span-5"
                    label="Complemento"
                    value={student.complement}
                  />
                  <DetailItem
                    className="md:col-span-12"
                    label="Endereço completo"
                    value={getAddressLabel(student)}
                  />
                </dl>
              </DetailGroup>

              <DetailGroup title="Contato">
                <dl className="grid gap-x-6 gap-y-4 md:grid-cols-12">
                  <DetailItem
                    className="md:col-span-6"
                    label="E-mail"
                    value={student.email}
                  />
                  <DetailItem
                    className="md:col-span-6"
                    label="Telefone"
                    value={formatPhoneLabel(student.phone)}
                  />
                </dl>
              </DetailGroup>

              <DetailGroup title="Acesso ao Portal do Estudante">
                <StudentPortalAccess
                  canCreate={canCreateAccess}
                  onCreate={onCreateAccess}
                  student={student}
                />
              </DetailGroup>
            </div>
          </DetailsSection>

          <DetailsSection
            icon={<GraduationCap />}
            isOpen={openSections.academic}
            onToggle={() => toggleSection("academic")}
            subtitle="Curso, instituição, linha, transporte e bolsa."
            title="Dados acadêmicos"
          >
            <div className="space-y-7">
              <DetailGroup title="Instituição e curso">
                <dl className="grid gap-x-6 gap-y-4 md:grid-cols-12">
                  <DetailItem
                    className="md:col-span-6"
                    label="Instituição"
                    value={getInstitutionLabel(student, institutionNamesById)}
                  />
                  <DetailItem
                    className="md:col-span-2"
                    label="Turno"
                    value={getShiftLabel(student.shift)}
                  />
                  <DetailItem
                    className="md:col-span-4"
                    label="Cidade de destino"
                    value={student.city_destination}
                  />
                  <DetailItem
                    className="md:col-span-6"
                    label="Curso"
                    value={getCourseLabel(student)}
                  />
                  <DetailItem
                    className="md:col-span-3"
                    label="Semestre"
                    value={getSemesterLabel(student)}
                  />
                  <DetailItem
                    className="md:col-span-3"
                    label="Previsão de conclusão"
                    value={formatDateLabel(student.expected_completion)}
                  />
                </dl>
              </DetailGroup>

              <DetailGroup title="Transporte e bolsa">
                <dl className="grid gap-x-6 gap-y-4 md:grid-cols-12">
                  <DetailItem
                    className="md:col-span-4"
                    label="Linha"
                    value={getLineLabel(student, lineNamesById)}
                  />
                  <DetailItem
                    className="md:col-span-4"
                    label="Já utiliza transporte"
                    value={formatBoolean(student.used_transport)}
                  />
                  <DetailItem
                    className="md:col-span-4"
                    label="Dias de uso do transporte"
                    value={getDaysOfWeekLabel(student.days_of_week)}
                  />
                  <DetailItem
                    className="md:col-span-6"
                    label="Possui bolsa"
                    value={formatBoolean(student.has_scholarship)}
                  />
                  <DetailItem
                    className="md:col-span-6"
                    label="Tipo de bolsa"
                    value={student.scholarship_type}
                  />
                </dl>
              </DetailGroup>
            </div>
          </DetailsSection>

          <DetailsSection
            icon={<FileText />}
            isOpen={openSections.documents}
            onToggle={() => toggleSection("documents")}
            subtitle="Documentos enviados na inscrição que gerou este cadastro."
            title="Documentos"
          >
            {student.documentos?.length ? (
              <ul className="divide-y divide-border-subtle">
                {student.documentos.map((documento) => (
                  <li
                    className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    key={documento.id}
                  >
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold text-brand-600">
                        {documento.name}
                      </span>
                      <span className="text-sm font-medium text-slate-500">
                        {documento.nome_original ?? documento.type}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StudentDocumentLink
                        href={
                          documento.preview_url ??
                          documento.download_url ??
                          documento.file_path ??
                          "#"
                        }
                        icon={<ExternalLink />}
                      >
                        Visualizar
                      </StudentDocumentLink>
                      <StudentDocumentLink
                        download
                        href={
                          documento.download_url ?? documento.file_path ?? "#"
                        }
                        icon={<Download />}
                      >
                        Baixar
                      </StudentDocumentLink>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm font-medium text-slate-700">
                Nenhum documento vinculado a este estudante.
              </p>
            )}
          </DetailsSection>

          <DetailsSection
            icon={<MessageSquareText />}
            isOpen={openSections.notes}
            onToggle={() => toggleSection("notes")}
            subtitle="Anotações registradas no cadastro do estudante."
            title="Observações"
          >
            <p className="text-sm font-medium text-slate-700">
              {student.observation || "Nenhuma observação cadastrada."}
            </p>
          </DetailsSection>
        </>
      )}
    </Modal>
  );
}
