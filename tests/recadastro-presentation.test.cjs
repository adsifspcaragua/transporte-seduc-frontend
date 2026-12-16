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
  // Fechar o outro inativa quem não concluiu o recadastro dele.
  assert.match(
    getPeriodoToggleConfirmation(novo, [atual, novo], 4).details[2],
    /^4 estudante\(s\) .* inativo/,
  );

  assert.equal(getPeriodoToggleConfirmation(novo, [novo]).details.length, 1);
});

test("closing a period says how many students become inactive until they finish", () => {
  const { getPeriodoToggleConfirmation } = loadPresentation();
  const aberto = periodo(1, "2026/2", "Aberto");

  const confirmacao = getPeriodoToggleConfirmation(aberto, [aberto], 3);
  assert.equal(confirmacao.title, "Fechar o recadastro 2026/2?");
  assert.equal(confirmacao.saveLabel, "Fechar recadastro");
  assert.match(
    confirmacao.details[0],
    /^3 estudante\(s\) .* inativo\(s\) até concluir/,
  );
  assert.match(
    confirmacao.details[0],
    /volta a ficar ativo quando você aprovar/,
  );
  assert.match(confirmacao.details[1], /continuam disponíveis para análise/);

  assert.match(
    getPeriodoToggleConfirmation(aberto, [aberto], 0).details[0],
    /ninguém será inativado/,
  );
  // Enquanto a contagem carrega, o aviso não inventa número.
  assert.match(
    getPeriodoToggleConfirmation(aberto, [aberto]).details[0],
    /^Quem não concluiu/,
  );
});

test("the cronograma deadline adds the extra days to the end of the period", () => {
  const { addDaysToDate, getCronogramaPrazoLabel } = loadPresentation();

  assert.equal(addDaysToDate("2027-02-28", 15), "2027-03-15");
  assert.equal(addDaysToDate("2027-12-25", 10), "2028-01-04");
  assert.equal(addDaysToDate("", 3), null);

  assert.equal(
    getCronogramaPrazoLabel({
      data_fim: "2027-02-28",
      prazo_cronograma_dias: 15,
    }),
    "Cronograma de aulas: até 15/03/2027 (+15 dias)",
  );
  assert.equal(
    getCronogramaPrazoLabel({
      data_fim: "2027-02-28",
      prazo_cronograma_dias: 1,
    }),
    "Cronograma de aulas: até 01/03/2027 (+1 dia)",
  );
  assert.equal(
    getCronogramaPrazoLabel({
      data_fim: "2027-02-28",
      prazo_cronograma_dias: 0,
    }),
    "Cronograma de aulas: até o fim do recadastro",
  );
});
