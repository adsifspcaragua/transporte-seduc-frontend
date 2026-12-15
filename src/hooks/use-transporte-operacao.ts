"use client";

import { useCachedQuery } from "@/hooks/use-cached-query";
import {
  operacaoLinhasQuery,
  operacaoResources,
} from "@/services/api/modules/transporte-operacao";
import type {
  TransportePeriod,
  TransporteRead,
} from "@/types/transporte-operacao";

function read<T>(result: {
  data: T[] | null | undefined;
  error: unknown;
  isLoading: boolean;
  isFetching: boolean;
}): TransporteRead<T> {
  return {
    data: result.data ?? undefined,
    isLoading: result.isLoading,
    error: result.error
      ? "Não foi possível consultar. Atualize para tentar novamente."
      : result.data === null
        ? "Seu perfil não permite esta consulta."
        : undefined,
  };
}

export function useTransporteOperacao(
  permissions: string[],
  period: TransportePeriod,
) {
  const linhas = useCachedQuery(
    permissions.includes("linhas.view") ? operacaoLinhasQuery : null,
  );
  const veiculos = useCachedQuery(
    operacaoResources.veiculos,
    permissions.includes("veiculos.view"),
  );
  const atribuicoes = useCachedQuery(
    operacaoResources.atribuicoes,
    permissions.includes("veiculos.view"),
  );
  const horarios = useCachedQuery(
    operacaoResources.horarios,
    permissions.includes("viagens.view"),
  );
  const pontos = useCachedQuery(
    operacaoResources.pontos,
    permissions.includes("geocercas.view"),
  );
  const vinculos = useCachedQuery(
    operacaoResources.vinculos,
    permissions.includes("geocercas.view"),
  );
  const dias = useCachedQuery(
    operacaoResources.dias,
    permissions.includes("viagens.view"),
    period,
  );
  const viagens = useCachedQuery(
    operacaoResources.viagens,
    permissions.includes("viagens.view"),
    period,
  );
  const results = [
    linhas,
    veiculos,
    atribuicoes,
    horarios,
    pontos,
    vinculos,
    dias,
    viagens,
  ];
  return {
    data: {
      linhas: read(linhas),
      veiculos: read(veiculos),
      atribuicoes: read(atribuicoes),
      horarios: read(horarios),
      pontos: read(pontos),
      vinculos: read(vinculos),
      dias: read(dias),
      viagens: read(viagens),
    },
    isLoading: linhas.isLoading,
    isFetching: results.some((result) => result.isFetching),
    refresh: () => Promise.all(results.map((result) => result.refresh())),
  };
}
