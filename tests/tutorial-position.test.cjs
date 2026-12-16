const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");
const ts = require("typescript");

function loadPosition() {
  const filename = path.resolve(
    __dirname,
    "../src/components/ui/tutorial/tutorialPosition.ts",
  );
  const source = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const exports = {};
  vm.runInNewContext(source, { exports }, { filename });
  return exports;
}

const tela = { width: 1440, height: 900 };
const cartao = { width: 400, height: 300 };

test("highlight gets a margin and is clipped to the window", () => {
  const { destaqueVisivel } = loadPosition();

  assert.deepEqual(
    {
      ...destaqueVisivel({ top: 100, left: 200, width: 300, height: 40 }, tela),
    },
    { top: 92, left: 192, width: 316, height: 56 },
  );
  // Um painel mais alto que a janela acende só a parte visível.
  assert.deepEqual(
    {
      ...destaqueVisivel(
        { top: 500, left: 0, width: 1440, height: 2000 },
        tela,
      ),
    },
    { top: 492, left: 4, width: 1432, height: 404 },
  );
});

test("card goes below, then above, then beside the highlight", () => {
  const { posicionarCartao } = loadPosition();

  assert.deepEqual(
    {
      ...posicionarCartao(
        { top: 100, left: 300, width: 200, height: 50 },
        cartao,
        tela,
      ),
    },
    { top: 162, left: 300 },
  );
  assert.deepEqual(
    {
      ...posicionarCartao(
        { top: 700, left: 300, width: 200, height: 50 },
        cartao,
        tela,
      ),
    },
    { top: 388, left: 300 },
  );
  // Alto demais para caber em cima ou embaixo: vai para o lado.
  assert.deepEqual(
    {
      ...posicionarCartao(
        { top: 200, left: 240, width: 600, height: 500 },
        cartao,
        tela,
      ),
    },
    { top: 200, left: 852 },
  );
  // Sem nenhum lugar livre, encosta no canto de baixo.
  assert.deepEqual(
    {
      ...posicionarCartao(
        { top: 100, left: 20, width: 1400, height: 700 },
        cartao,
        tela,
      ),
    },
    { top: 584, left: 1024 },
  );
});

test("card stays inside the window and is centred without a highlight", () => {
  const { posicionarCartao } = loadPosition();

  assert.deepEqual(
    {
      ...posicionarCartao(
        { top: 100, left: 1300, width: 100, height: 40 },
        cartao,
        tela,
      ),
    },
    { top: 152, left: 1024 },
  );
  assert.deepEqual(
    { ...posicionarCartao(null, cartao, tela) },
    { top: 300, left: 520 },
  );
});

test("on a phone the card docks at the bottom, or at the top over a low highlight", () => {
  const { posicionarCartao } = loadPosition();
  const celular = { width: 390, height: 844 };
  const cartaoCelular = { width: 358, height: 380 };

  assert.deepEqual(
    {
      ...posicionarCartao(
        { top: 90, left: 8, width: 374, height: 120 },
        cartaoCelular,
        celular,
      ),
    },
    { top: 448, left: 16 },
  );
  assert.deepEqual(
    {
      ...posicionarCartao(
        { top: 600, left: 8, width: 374, height: 120 },
        cartaoCelular,
        celular,
      ),
    },
    { top: 16, left: 16 },
  );
  // Alto demais para os dois lados: fica no rodapé.
  assert.deepEqual(
    {
      ...posicionarCartao(
        { top: 90, left: 8, width: 374, height: 700 },
        cartaoCelular,
        celular,
      ),
    },
    { top: 448, left: 16 },
  );
});

test("blocker cuts a hole exactly over the highlight", () => {
  const { recorteDoBloqueio } = loadPosition();

  assert.equal(recorteDoBloqueio(null), undefined);
  assert.match(
    recorteDoBloqueio({ top: 10, left: 20, width: 30, height: 40 }),
    /^polygon\(evenodd, .*20px 10px, 20px 50px, 50px 50px, 50px 10px, 20px 10px\)$/,
  );
});
