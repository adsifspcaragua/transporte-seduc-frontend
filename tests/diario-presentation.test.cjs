const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");
const ts = require("typescript");

function loadPresentation() {
  const filename = path.resolve(
    __dirname,
    "../src/components/ui/diario/diarioPresentation.ts",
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

test("month helpers use Caraguatatuba time and cross the year", () => {
  const { currentMonth, shiftMonth, monthLabel } = loadPresentation();

  // 01/01 01:00 UTC ainda e 31/12 no horario de Brasilia.
  assert.equal(currentMonth(new Date("2027-01-01T01:00:00Z")), "2026-12");
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
  assert.equal(shiftMonth("2026-01", -1), "2025-12");
  assert.equal(monthLabel("2026-11"), "Novembro de 2026");
});

test("calendar cells start on the weekday of day one and close the weeks", () => {
  const { calendarCells } = loadPresentation();
  // Dezembro de 2026 comeca numa terca (2) e tem 31 dias.
  const dias = Array.from({ length: 31 }, (_, i) => ({
    dia_semana: (2 + i) % 7,
  }));

  const casas = calendarCells(dias);

  assert.equal(casas.length, 35);
  assert.deepEqual([...casas.slice(0, 3)], [null, null, 0]);
  assert.equal(casas[32], 30);
  assert.deepEqual([...casas.slice(33)], [null, null]);
});

test("weekday and percent labels read naturally", () => {
  const { weekdaysLabel, percentLabel } = loadPresentation();

  assert.equal(weekdaysLabel([3, 1]), "Seg e Qua");
  assert.equal(weekdaysLabel([1, 2, 3, 4, 5]), "Seg, Ter, Qua, Qui e Sex");
  assert.equal(weekdaysLabel([]), "Nenhum dia informado");
  assert.equal(percentLabel(87.5), "87,5%");
  assert.equal(percentLabel(null), "—");
});
