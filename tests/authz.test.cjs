const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");
const ts = require("typescript");

function loadModule(file) {
  const filename = path.resolve(__dirname, "../src", file);
  const source = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const exports = {};
  vm.runInNewContext(
    source,
    {
      exports,
      require(name) {
        return name.startsWith("@/")
          ? loadModule(`${name.slice(2)}.ts`)
          : require(name);
      },
    },
    { filename },
  );
  return exports;
}

function loadAuthz() {
  return loadModule("utils/authz.ts");
}

test("autoriza permissao individual e nega permissao ausente", () => {
  const { can } = loadAuthz();
  const permissions = ["linhas.view"];

  assert.equal(can(permissions, "linhas.view"), true);
  assert.equal(can(permissions, "linhas.write"), false);
});

test("autoriza recadastramento por qualquer permissao de leitura prevista", () => {
  const { hasRouteAccess } = loadAuthz();

  assert.equal(hasRouteAccess("/recadastramento", ["periodos.view"]), true);
  assert.equal(hasRouteAccess("/recadastramento", ["solicitacoes.view"]), true);
  assert.equal(hasRouteAccess("/recadastramento", ["linhas.view"]), false);
});

test("protege solicitacoes de inscricao com a permissao do endpoint consumido", () => {
  const { hasRouteAccess } = loadAuthz();

  assert.equal(hasRouteAccess("/solicitacoes", ["inscricoes.view"]), true);
  assert.equal(hasRouteAccess("/solicitacoes", ["solicitacoes.view"]), false);
});

test("mantem dashboard e perfil livres para usuario autenticado", () => {
  const { hasRouteAccess } = loadAuthz();

  assert.equal(hasRouteAccess("/", []), true);
  assert.equal(hasRouteAccess("/perfil", []), true);
});

test("nega acesso direto a rota protegida sem permissao", () => {
  const { hasRouteAccess } = loadAuthz();

  assert.equal(hasRouteAccess("/usuarios", ["linhas.view"]), false);
});

test("protege as novas áreas e preserva acesso específico", () => {
  const { hasRouteAccess } = loadAuthz();
  assert.equal(hasRouteAccess("/transportes/linhas/1", ["linhas.view"]), true);
  assert.equal(
    hasRouteAccess("/embarques/presencas", ["presencas.view"]),
    true,
  );
  assert.equal(
    hasRouteAccess("/embarques/dispositivos", ["dispositivos.view"]),
    true,
  );
  assert.equal(hasRouteAccess("/administracao", ["roles.view"]), true);
  assert.equal(hasRouteAccess("/embarques", ["linhas.view"]), false);
});

test("restringe a navegação direta de cada submódulo à permissão correspondente", () => {
  const { hasRouteAccess } = loadAuthz();
  for (const [route, allowed, denied] of [
    ["/administracao/cargos", "roles.view", "auditoria.view"],
    ["/administracao/instituicoes", "instituicoes.delete", "roles.view"],
    ["/administracao/auditoria", "auditoria.view", "instituicoes.write"],
    ["/transportes/recursos/veiculos", "veiculos.view", "geocercas.view"],
    [
      "/transportes/recursos/pontos-de-embarque",
      "geocercas.view",
      "veiculos.view",
    ],
    ["/recadastramento/periodos", "periodos.view", "solicitacoes.view"],
    ["/recadastramento/solicitacoes", "solicitacoes.view", "periodos.view"],
  ]) {
    assert.equal(hasRouteAccess(route, [allowed]), true, route);
    assert.equal(hasRouteAccess(route, [denied]), false, route);
  }
});
