/**
 * Diário de classe do transporte: cada dia do mês com a situação do estudante.
 * A falta só existe nos dias da semana que ele escolheu usar o ônibus.
 */
export type DiarioSituacao =
  | "presente"
  | "falta"
  | "justificada"
  | "feriado"
  | "nao_usa"
  | "sem_viagem"
  | "hoje"
  | "futuro"
  | "antes";

export type DiarioDia = {
  data: string;
  // 0 = domingo, como no Carbon e no `days_of_week` do estudante.
  dia_semana: number;
  feriado: string | null;
  com_viagem: boolean;
};

export type DiarioTotais = {
  presencas: number;
  faltas: number;
  justificadas: number;
  percentual_presenca: number | null;
};

export type DiarioDoMes = {
  dias_semana: number[];
  // Na mesma ordem de `dias`.
  situacoes: DiarioSituacao[];
  totais: DiarioTotais;
};

export type DiarioLinhaResumo = { id: number; name: string };

export type DiarioEstudante = DiarioDoMes & {
  mes: string;
  linha: DiarioLinhaResumo | null;
  dias: DiarioDia[];
};

export type DiarioLinha = {
  mes: string;
  linha: DiarioLinhaResumo;
  dias: DiarioDia[];
  estudantes: Array<DiarioDoMes & { id: number; name: string }>;
};
