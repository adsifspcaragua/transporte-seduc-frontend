const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");
const ts = require("typescript");

function loadPresentation() {
  const filename = path.resolve(
    __dirname,
    "../src/components/ui/recadastro/recadastroPresentation.ts",
  );
  const source = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const exports = {};
  vm.runInNewContext(source, { exports, Intl, Date }, { filename });
  return exports;
}

const periodo = (id, referencia, status) => ({
  id,
  ano: 2027,
  semestre: 1,
  referencia,
  data_inicio: "2027-02-01",
  data_fim: "2027-02-28",
  status,
  observacoes: null,
});

test("opening a period warns that every student can send and names the one that closes", () => {
  const { getPeriodoToggleConfirmation } = loadPresentation();
  const novo = periodo(2, "2027/1", "Fechado");
  const atual = periodo(1, "2026/2", "Aberto");

  const confirmacao = getPeriodoToggleConfirmation(novo, [atual, novo]);
  assert.equal(confirmacao.title, "Abrir o recadastro 2027/1?");
  assert.equal(confirmacao.saveLabel, "Abrir recadastro");
  assert.match(confirmacao.details[0], /Todos os estudantes/);
  assert.match(confirmacao.details[0], /01\/02\/2027 a 28\/02\/2027/);
  assert.match(confirmacao.details[1], /2026\/2.*será fechado/);

  assert.equal(getPeriodoToggleConfirmation(novo, [novo]).details.length, 1);
});

test("closing a period warns that pending corrections stop too", () => {
  const { getPeriodoToggleConfirmation } = loadPresentation();
  const aberto = periodo(1, "2026/2", "Aberto");

  const confirmacao = getPeriodoToggleConfirmation(aberto, [aberto]);
  assert.equal(confirmacao.title, "Fechar o recadastro 2026/2?");
  assert.equal(confirmacao.saveLabel, "Fechar recadastro");
  assert.match(confirmacao.details[0], /não conseguem mais corrigir/);
  assert.match(confirmacao.details[1], /continuam disponíveis para análise/);
});
