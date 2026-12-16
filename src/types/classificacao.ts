export type ClassificacaoLinha = {
  id: number;
  name: string;
  description?: string | null;
};

export type ClassificacaoPosicao = {
  posicao: number;
  name: string;
  inscrito_em: string | null;
};

export type ClassificacaoLinhaFila = {
  linha: ClassificacaoLinha;
  classificacao: ClassificacaoPosicao[];
  total: number;
};
