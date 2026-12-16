import type {
  PeriodoRecadastro,
  SolicitacaoRecadastro,
} from "@/types/recadastro";

export type PeriodoSortOrder = "recentes" | "antigos";

function normalizeSearchValue(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR")
    .replace(/[^a-z0-9]/g, "")
    .trim();
}

export function sortPeriodos(
  periodos: PeriodoRecadastro[],
  order: PeriodoSortOrder,
) {
  return [...periodos].sort((first, second) => {
    const firstReference = first.ano * 10 + first.semestre;
    const secondReference = second.ano * 10 + second.semestre;

    return order === "recentes"
      ? secondReference - firstReference
      : firstReference - secondReference;
  });
}

export function filterSolicitacoes(
  solicitacoes: SolicitacaoRecadastro[],
  search: string,
  status: string,
) {
  const normalizedSearch = normalizeSearchValue(search);

  return solicitacoes.filter((solicitacao) => {
    const matchesStatus = status === "todos" || solicitacao.status === status;
    const searchableContent = normalizeSearchValue(
      [
        solicitacao.estudante.name,
        solicitacao.estudante.cpf ?? "",
        solicitacao.periodo.referencia,
      ].join(" "),
    );

    return matchesStatus && searchableContent.includes(normalizedSearch);
  });
}

export function formatRecadastroDate(value: string | null | undefined) {
  if (!value) return "Data não informada";

  const date = new Date(value.includes("T") ? value : `${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("pt-BR").format(date);
}

/** Soma dias a uma data AAAA-MM-DD sem passar por fuso horário. */
export function addDaysToDate(value: string, days: number) {
  const [year, month, day] = value.split("-").map(Number);

  if (!year || !month || !day || !Number.isFinite(days)) return null;

  const date = new Date(Date.UTC(year, month - 1, day + Math.trunc(days)));

  return date.toISOString().slice(0, 10);
}

/**
 * Até quando quem não tinha o cronograma de aulas ainda pode enviá-lo. Zero
 * dias: o cronograma segue o recadastro, como os outros documentos.
 */
export function getCronogramaPrazoLabel(
  periodo: Pick<PeriodoRecadastro, "data_fim" | "prazo_cronograma_dias">,
) {
  const dias = periodo.prazo_cronograma_dias ?? 0;

  if (dias <= 0) return "Cronograma de aulas: até o fim do recadastro";

  const ate = addDaysToDate(periodo.data_fim, dias);

  return `Cronograma de aulas: até ${formatRecadastroDate(ate)} (+${dias} ${dias === 1 ? "dia" : "dias"})`;
}

export function formatRecadastroDateTime(value: string | null | undefined) {
  if (!value) return "Envio não informado";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

export function getRecadastroBadgeClass(status: string) {
  if (status === "Aprovado" || status === "Aberto") {
    return "bg-emerald-100 text-emerald-700";
  }

  if (status === "Rejeitado") {
    return "bg-danger-600/10 text-danger-700";
  }

  if (status === "Em analise") {
    return "bg-blue-100 text-blue-700";
  }

  return "bg-amber-100 text-amber-700";
}

export function getRecadastroStatusLabel(status: string) {
  if (status === "Em analise") return "Em análise";
  if (status === "Pendencia") return "Com pendência";

  return status;
}

// Abrir e fechar valem para todos os estudantes na hora, por isso a tela pede
// confirmação dizendo exatamente o que vai acontecer.
/** O período aberto que será fechado ao confirmar: o próprio, ou o outro aberto. */
export function getPeriodoQueFecha(
  periodo: PeriodoRecadastro,
  periodos: PeriodoRecadastro[],
) {
  if (periodo.status === "Aberto") return periodo;

  return periodos.find(
    (outro) => outro.id !== periodo.id && outro.status === "Aberto",
  );
}

/**
 * Fechar inativa quem não concluiu o recadastro, até concluir. `semRecadastro`
 * é quantos serão inativados; null enquanto a contagem carrega.
 */
function avisoInativacao(semRecadastro: number | null) {
  if (semRecadastro === 0) {
    return "Todos os estudantes ativos já concluíram o recadastro: ninguém será inativado.";
  }

  const quem =
    semRecadastro === null
      ? "Quem não concluiu o recadastro fica"
      : `${semRecadastro} estudante(s) que não concluíram o recadastro ficarão`;

  return `${quem} inativo(s) até concluir. Ainda dá para enviar atrasado pela Área do Aluno, e o estudante volta a ficar ativo quando você aprovar.`;
}

export function getPeriodoToggleConfirmation(
  periodo: PeriodoRecadastro,
  periodos: PeriodoRecadastro[],
  semRecadastro: number | null = null,
) {
  if (periodo.status === "Aberto") {
    return {
      title: `Fechar o recadastro ${periodo.referencia}?`,
      saveLabel: "Fechar recadastro",
      details: [
        avisoInativacao(semRecadastro),
        "Quem está em dia não envia mais nada deste período. Os recadastros já recebidos continuam disponíveis para análise.",
      ],
    };
  }

  const outroAberto = getPeriodoQueFecha(periodo, periodos);

  return {
    title: `Abrir o recadastro ${periodo.referencia}?`,
    saveLabel: "Abrir recadastro",
    details: [
      `Todos os estudantes passam a poder enviar o recadastro pela Área do Aluno. Prazo informado: ${formatRecadastroDate(periodo.data_inicio)} a ${formatRecadastroDate(periodo.data_fim)}.`,
      ...(outroAberto
        ? [
            `O período ${outroAberto.referencia}, que está aberto, será fechado: só um recadastro fica aberto por vez.`,
            avisoInativacao(semRecadastro),
          ]
        : []),
    ],
  };
}
