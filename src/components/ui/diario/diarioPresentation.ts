import type { DiarioDia, DiarioSituacao } from "@/types/diario";

type SituacaoVisual = {
  label: string;
  // Letra do quadradinho no diário da linha; vazio quando a cor já basta.
  sigla: string;
  className: string;
};

export const DIARIO_SITUACOES: Record<DiarioSituacao, SituacaoVisual> = {
  presente: {
    label: "Presente",
    sigla: "P",
    className: "bg-emerald-500 text-white",
  },
  falta: { label: "Falta", sigla: "F", className: "bg-danger-600 text-white" },
  justificada: {
    label: "Falta justificada",
    sigla: "J",
    className: "bg-sky-500 text-white",
  },
  feriado: {
    label: "Feriado ou sem operação",
    sigla: "",
    className: "bg-amber-200 text-amber-900",
  },
  nao_usa: {
    label: "Não usa o ônibus neste dia",
    sigla: "·",
    className: "bg-slate-100 text-slate-400",
  },
  sem_viagem: {
    label: "Sem viagem da linha",
    sigla: "",
    className: "border border-dashed border-slate-300 bg-white",
  },
  hoje: {
    label: "Hoje, ainda sem registro",
    sigla: "",
    className: "border-2 border-brand-600 bg-white",
  },
  futuro: { label: "Ainda não chegou", sigla: "", className: "bg-transparent" },
  antes: {
    label: "Antes do cadastro",
    sigla: "",
    className: "bg-transparent",
  },
};

/** O que aparece na legenda: os estados que contam ou explicam a contagem. */
export const DIARIO_LEGENDA: DiarioSituacao[] = [
  "presente",
  "falta",
  "justificada",
  "feriado",
  "nao_usa",
  "sem_viagem",
];

export const DIAS_SEMANA_CURTOS = [
  "Dom",
  "Seg",
  "Ter",
  "Qua",
  "Qui",
  "Sex",
  "Sáb",
] as const;

export const DIAS_SEMANA_LETRA = ["D", "S", "T", "Q", "Q", "S", "S"] as const;

const FUSO = "America/Sao_Paulo";

/** Mês corrente no fuso de Caraguatatuba, no formato AAAA-MM. */
export function currentMonth(now = new Date()) {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(now);
  const ano = partes.find((parte) => parte.type === "year")?.value;
  const mes = partes.find((parte) => parte.type === "month")?.value;

  return `${ano}-${mes}`;
}

export function shiftMonth(mes: string, delta: number) {
  const [ano, numero] = mes.split("-").map(Number);
  const data = new Date(Date.UTC(ano, numero - 1 + delta, 1));

  return data.toISOString().slice(0, 7);
}

/** "dezembro de 2026" → "Dezembro de 2026". */
export function monthLabel(mes: string) {
  const [ano, numero] = mes.split("-").map(Number);
  const texto = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(new Date(Date.UTC(ano, numero - 1, 1)));

  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** "2026-12-25" → "25/12". */
export function dayMonthLabel(data: string) {
  const [, mes, dia] = data.split("-");

  return `${dia}/${mes}`;
}

/**
 * Casas do calendário do mês, de domingo a sábado: `null` preenche os dias
 * antes do dia 1 e depois do último, para fechar as semanas.
 */
export function calendarCells(dias: Pick<DiarioDia, "dia_semana">[]) {
  const inicio = dias[0]?.dia_semana ?? 0;
  const casas: Array<number | null> = [
    ...Array.from({ length: inicio }, () => null),
    ...dias.map((_, indice) => indice),
  ];

  while (casas.length % 7 !== 0) casas.push(null);

  return casas;
}

/** [1, 3] → "Seg e Qua"; [1, 2, 3] → "Seg, Ter e Qua". */
export function weekdaysLabel(dias: number[]) {
  const nomes = [...dias]
    .sort((a, b) => a - b)
    .map((dia) => DIAS_SEMANA_CURTOS[dia])
    .filter(Boolean);

  if (nomes.length === 0) return "Nenhum dia informado";
  if (nomes.length === 1) return nomes[0];

  return `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}`;
}

export function percentLabel(valor: number | null) {
  if (valor === null) return "—";

  return `${valor.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
}
