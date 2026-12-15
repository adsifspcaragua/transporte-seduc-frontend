import type { TransporteResource } from "@/types/transporte";

// As listas incluem referências relacionadas; nomes e dados embutidos também
// precisam ser revalidados quando o cadastro de origem muda.
export function transporteQueryTags(
  resource: TransporteResource,
): readonly string[] {
  const dependencies: Record<TransporteResource, string[]> = {
    veiculos: ["veiculos", "atribuicoes", "linhas"],
    atribuicoes: ["atribuicoes", "veiculos", "linhas", "users"],
    horarios: ["horarios", "linhas"],
    viagens: ["viagens", "veiculos", "linhas", "users"],
    dias: ["dias", "linhas", "users"],
    pontos: ["pontos", "vinculos", "linhas"],
    vinculos: ["vinculos", "linhas", "pontos"],
    autorizacoes: ["autorizacoes", "estudantes", "linhas", "users"],
    solicitacoes: ["solicitacoes", "estudantes", "users"],
    dispositivos: ["dispositivos", "estudantes", "users"],
    presencas: [
      "presencas",
      "estudantes",
      "viagens",
      "veiculos",
      "linhas",
      "pontos",
      "users",
    ],
    tentativas: [
      "tentativas",
      "estudantes",
      "viagens",
      "veiculos",
      "linhas",
      "users",
    ],
    auditoria: ["auditoria", "users"],
    roles: ["roles"],
    instituicoes: ["instituicoes", "linhas"],
  };
  return dependencies[resource];
}

// Dependências de leitura afetadas por cada família de escrita. Endpoints
// desconhecidos mantêm a invalidação conservadora da infraestrutura existente.
export function mutationQueryTags(url = ""): readonly string[] | undefined {
  const path = url
    .split("?")[0]
    .replace(/^https?:\/\/[^/]+/, "")
    .replace(/^\/api\//, "/");
  if (/^\/inscricoes\/validar-step\/?$/.test(path)) return [];
  if (/^\/estudantes(?:\/|$)/.test(path))
    return [
      "estudantes",
      "users",
      "linhas",
      "dashboard",
      "recadastro",
      "operacao",
      "auditoria",
    ];
  if (/^\/inscricoes(?:\/|$)/.test(path))
    return [
      "inscricoes",
      "estudantes",
      "linhas",
      "dashboard",
      "operacao",
      "auditoria",
    ];
  if (/^\/reecadastro(?:\/|$)/.test(path))
    return [
      "periodos",
      "recadastro",
      "estudantes",
      "linhas",
      "dashboard",
      "operacao",
      "auditoria",
    ];
  if (/^\/linha(?:\/|$)/.test(path))
    return ["linhas", "estudantes", "dashboard", "operacao", "auditoria"];
  if (/^\/users(?:\/|$)/.test(path)) return ["users", "auditoria"];
  if (path === "/me")
    return ["users", "estudantes", "inscricoes", "recadastro", "auditoria"];
  if (
    path === "/me/password" ||
    path === "/me/avatar" ||
    path.startsWith("/me/sessions/")
  )
    return ["auditoria"];
  if (path.startsWith("/me/contact/")) return [];
  if (/^\/roles(?:\/|$)/.test(path)) return ["roles", "users", "auditoria"];
  if (/^\/(instituicao|curso)(?:\/|$)/.test(path))
    return [
      "instituicoes",
      "opcoes",
      "estudantes",
      "inscricoes",
      "recadastro",
      "auditoria",
    ];
  if (/^\/dispositivos(?:\/|$)/.test(path))
    return ["dispositivos", "solicitacoes", "indicadores", "auditoria"];
  if (/^\/presencas(?:\/|$)/.test(path))
    return ["presencas", "tentativas", "indicadores", "auditoria"];
  const resources: Record<string, string[]> = {
    veiculos: ["veiculos", "atribuicoes", "viagens"],
    "horarios-viagem": ["horarios", "viagens"],
    viagens: ["viagens"],
    "dias-sem-operacao": ["dias", "viagens"],
    "pontos-embarque": ["pontos", "vinculos"],
    "autorizacoes-linha": ["autorizacoes"],
  };
  const resourcesAffected = resources[path.split("/")[1]];
  return resourcesAffected
    ? [...resourcesAffected, "operacao", "auditoria"]
    : undefined;
}
