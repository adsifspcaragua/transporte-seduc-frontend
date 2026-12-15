import { dashboardService } from "@/services/api/modules/dashboard";
import { estudanteService } from "@/services/api/modules/estudante";
import { inscricaoService } from "@/services/api/modules/inscricao";
import { linhaService } from "@/services/api/modules/linha";
import { recadastroService } from "@/services/api/modules/recadastro";
import { userService } from "@/services/api/modules/user";
import {
  createCachedQuery,
  QUERY_STALE_TIME_MS,
} from "@/services/api/query-cache";
import type { PaginatedEstudantes } from "@/types/estudante";
import type { SolicitacoesRecadastroParams } from "@/types/recadastro";

export const dashboardQuery = createCachedQuery(
  dashboardService.resumo,
  QUERY_STALE_TIME_MS,
  ["dashboard"],
);
export const linhasQuery = createCachedQuery(
  linhaService.list,
  QUERY_STALE_TIME_MS,
  ["linhas"],
);
export const usersQuery = createCachedQuery(
  userService.list,
  QUERY_STALE_TIME_MS,
  ["users"],
);
export const studentsQuery = createCachedQuery(
  (
    page: number = 1,
    perPage: number = 10,
    query?: string,
  ): Promise<PaginatedEstudantes> =>
    query
      ? estudanteService.list(page, perPage, "", query)
      : estudanteService.list(page, perPage),
  QUERY_STALE_TIME_MS,
  ["estudantes"],
);
export const studentSearchQuery = createCachedQuery(
  (search: string, page: number) => estudanteService.list(page, 15, search),
  QUERY_STALE_TIME_MS,
  ["estudantes"],
);
export const studentReferenceQuery = createCachedQuery(
  (id: string) =>
    id ? estudanteService.detail(Number(id)) : Promise.resolve(null),
  QUERY_STALE_TIME_MS,
  ["estudantes"],
);

export const studentOptionsQuery = createCachedQuery(
  async () => {
    const [cursos, instituicoes, linhas] = await Promise.all([
      inscricaoService.listCursos(),
      inscricaoService.listInstituicoes(),
      linhasQuery.fetch().catch(() => linhasQuery.getSnapshot().data ?? []),
    ]);
    return { cursos, instituicoes, linhas };
  },
  QUERY_STALE_TIME_MS,
  ["opcoes", "linhas"],
);

export const inscricoesQuery = createCachedQuery(
  inscricaoService.listInscricoes,
  QUERY_STALE_TIME_MS,
  ["inscricoes"],
);

export const recadastroPeriodosQuery = createCachedQuery(
  (enabled: boolean) =>
    enabled ? recadastroService.listPeriodos() : Promise.resolve([]),
  QUERY_STALE_TIME_MS,
  ["periodos"],
);
export const recadastroSolicitacoesQuery = createCachedQuery(
  (enabled: boolean, filters: SolicitacoesRecadastroParams = {}) =>
    enabled
      ? recadastroService.listSolicitacoes(filters)
      : Promise.resolve(null),
  QUERY_STALE_TIME_MS,
  ["recadastro"],
);
