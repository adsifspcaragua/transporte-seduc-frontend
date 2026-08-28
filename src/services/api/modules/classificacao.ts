import { publicApi } from "@/services/api/client";
import { API_ENDPOINTS } from "@/services/api/endpoints";
import type {
  ClassificacaoLinha,
  ClassificacaoLinhaFila,
} from "@/types/classificacao";

type DataResponse<T> = { data: T };

// A tela é pública: usa o cliente sem cookie/CSRF, como o restante do que o
// estudante acessa sem login.
export const classificacaoService = {
  async linhas() {
    const { data } = await publicApi.get<DataResponse<ClassificacaoLinha[]>>(
      API_ENDPOINTS.CLASSIFICACAO.LINHAS,
    );
    return data.data;
  },

  async fila(linhaId: number | string) {
    const { data } = await publicApi.get<DataResponse<ClassificacaoLinhaFila>>(
      API_ENDPOINTS.CLASSIFICACAO.BY_LINHA(linhaId),
    );
    return data.data;
  },
};
