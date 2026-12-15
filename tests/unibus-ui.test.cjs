const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const ts = require("typescript");

const cache = new Map();
function loadComponent(file) {
  const absolute = path.resolve(__dirname, "..", file);
  if (cache.has(absolute)) return cache.get(absolute);
  const exports = {};
  cache.set(absolute, exports);
  vm.runInNewContext(
    ts.transpileModule(fs.readFileSync(absolute, "utf8"), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
    }).outputText,
    {
      exports,
      require(name) {
        if (name === "@/hooks/use-cached-query")
          return {
            useCachedQuery: () => ({
              data: [{ id: 4, name: "Linha Centro" }],
              isLoading: false,
              isFetching: false,
              refresh: async () => {},
            }),
          };
        if (name === "@/services/api/page-queries") return { linhasQuery: {} };
        if (name === "@/services/api/modules/transporte")
          return { transporteQuery: {} };
        if (name === "@/services/api/modules/auth") return { authService: {} };
        // The Next router and authenticated session belong to the running app.
        if (name === "next/navigation") {
          return { usePathname: () => "/recadastramento" };
        }
        if (name === "@/hooks/use-authz") {
          return {
            useAuthz: () => ({
              can: () => true,
              canAny: () => true,
              permissions: [],
            }),
          };
        }
        if (name === "@/hooks/use-auth") {
          return { useAuth: () => ({ user: null, signOut: () => {} }) };
        }
        if (!name.startsWith("@/") && !name.startsWith(".")) {
          return require(name);
        }
        const base = name.startsWith("@/")
          ? path.resolve(__dirname, "../src", name.slice(2))
          : path.resolve(path.dirname(absolute), name);
        const target = [".tsx", ".ts", "/index.ts"].find((suffix) =>
          fs.existsSync(base + suffix),
        );
        return loadComponent(
          path.relative(path.resolve(__dirname, ".."), base + target),
        );
      },
    },
  );
  return exports;
}

test("a paginação usa o Select global e permite navegar com um limite de 5 registros", () => {
  const { Pagination } = loadComponent("src/components/pagination/index.ts");
  const html = renderToStaticMarkup(
    React.createElement(Pagination, {
      currentPage: 1,
      lastPage: 2,
      from: 1,
      to: 5,
      total: 8,
      perPage: 5,
      perPageOptions: [5, 10],
      onPageChange() {},
      onPerPageChange() {},
    }),
  );

  assert.match(html, /aria-haspopup="listbox"[^>]*aria-label="Por página"/);
  assert.match(html, /aria-current="page"/);
  assert.match(html, /aria-label="Próxima página"/);
});

test("os dois portais entram por CPF e apontam para a recuperação no contexto certo", () => {
  for (const [route, heading, submit, recovery, other] of [
    [
      "login",
      "Acesso administrativo",
      "Entrar",
      "administrativo",
      "/area-estudante",
    ],
    [
      "area-estudante",
      "Portal do estudante",
      "Entrar no portal",
      "estudante",
      "/login",
    ],
  ]) {
    const { default: LoginPage } = loadComponent(
      `src/app/(auth)/${route}/page.tsx`,
    );
    const html = renderToStaticMarkup(React.createElement(LoginPage));

    assert.match(html, new RegExp(`<h1[^>]*>${heading}</h1>`));
    assert.match(html, /name="cpf"/);
    assert.match(html, /placeholder="Digite seu CPF"/);
    assert.match(html, /inputmode="numeric"/i);
    assert.match(html, /autocomplete="username"/i);
    assert.match(html, /name="password"/);
    assert.match(html, /aria-label="Mostrar senha"/);
    assert.match(
      html,
      new RegExp(`<button type="submit"[^>]*>.*>${submit}</span></button>`),
    );
    assert.ok(html.includes(`href="/recuperar-senha?portal=${recovery}"`));
    assert.ok(html.includes(`href="${other}"`));
    assert.doesNotMatch(html, /CPF ou e-mail|type="email"/);
    assert.equal(
      html.includes('href="/area-aluno"'),
      route === "area-estudante",
    );
    assert.match(html, /type="checkbox"[^>]*name="rememberLogin"/);
    assert.match(html, /Lembrar usuário/);
  }
});

test("page header retains heading and wraps its actions", () => {
  const { PageHeader } = loadComponent(
    "src/components/ui/layout/PageHeader.tsx",
  );
  const html = renderToStaticMarkup(
    React.createElement(PageHeader, {
      title: "Estudantes",
      description: "Consulte os cadastros.",
      actions: React.createElement("button", null, "Exportar"),
    }),
  );
  assert.match(html, /<h1[^>]*>Estudantes<\/h1>/);
  assert.match(html, /Consulte os cadastros/);
  assert.match(html, /flex-wrap/);
  assert.match(html, /Exportar/);
});

test("table background refresh preserves rows and announces busy state", () => {
  const { default: DataTable } = loadComponent(
    "src/components/table/DataTable.tsx",
  );
  const html = renderToStaticMarkup(
    React.createElement(DataTable, {
      columns: [{ key: "name", label: "Nome" }],
      data: [{ id: 1, name: "Ana" }],
      getRowKey: (row) => row.id,
      gridClassName: "md:grid-cols-1",
      fetching: true,
      renderRow: (row) => React.createElement("article", null, row.name),
    }),
  );
  assert.match(html, /aria-busy="true"/);
  assert.match(html, /Atualizando/);
  assert.match(html, /Ana/);
});

test("slow trips do not hide the loaded capacity or points of a line", () => {
  const { TransporteLinhaResumo } = loadComponent(
    "src/components/ui/transportes/TransporteLinhaResumo.tsx",
  );
  const snapshot = Object.fromEntries(
    [
      "linhas",
      "veiculos",
      "atribuicoes",
      "horarios",
      "pontos",
      "vinculos",
      "dias",
      "viagens",
    ].map((key) => [key, { data: [] }]),
  );
  snapshot.viagens = { isLoading: true };
  const html = renderToStaticMarkup(
    React.createElement(TransporteLinhaResumo, {
      linha: { id: 1, name: "Centro", max_capacity: 42, ocupacao: 20 },
      snapshot,
      period: { de: "2026-12-09", ate: "2026-12-09" },
    }),
  );
  assert.match(html, /42 \/ 20/);
  assert.match(html, /Pontos ativos/);
  assert.match(html, /Carregando viagens/);
});

test("filter query errors offer an accessible retry", () => {
  const { QueryFeedback } = loadComponent(
    "src/components/feedback/QueryFeedback.tsx",
  );
  const html = renderToStaticMarkup(
    React.createElement(QueryFeedback, {
      error: "Falha ao carregar opções dos filtros.",
      onRetry() {},
    }),
  );
  assert.match(html, /role="alert"/);
  assert.match(html, /Falha ao carregar opções/);
  assert.match(html, /Tentar novamente/);
  assert.match(html, /type="button"/);
});

test("recadastro keeps heading and filters while only results load", () => {
  const { RecadastroSolicitacoesSection } = loadComponent(
    "src/components/ui/recadastro/RecadastroSolicitacoesSection.tsx",
  );
  const html = renderToStaticMarkup(
    React.createElement(RecadastroSolicitacoesSection, {
      canAnalyze: true,
      loading: true,
      solicitacoes: [],
      meta: null,
      periodos: [],
      page: 2,
      search: "Ana",
      status: "todos",
      periodoId: "",
      onPageChange() {},
      onSearchChange() {},
      onStatusChange() {},
      onPeriodoChange() {},
      onAnalyze() {},
    }),
  );
  assert.match(html, /Solicitações de recadastro/);
  assert.match(html, /value="Ana"/);
  assert.match(html, /aria-label="Filtrar solicitações por status"/);
  assert.match(html, /Carregando solicitações/);
  assert.doesNotMatch(html, /Nenhuma solicitação encontrada/);
});

test("first table load has a structured fallback without data", () => {
  const { default: DataTable } = loadComponent(
    "src/components/table/DataTable.tsx",
  );
  const html = renderToStaticMarkup(
    React.createElement(DataTable, {
      columns: [{ key: "name", label: "Nome" }],
      data: [],
      getRowKey: (row) => row.id,
      gridClassName: "md:grid-cols-1",
      loading: true,
      renderRow: () => null,
    }),
  );
  assert.match(html, /aria-busy="true"/);
  assert.match(html, /Carregando registros/);
  assert.match(html, /Nome/);
  assert.doesNotMatch(html, /Nenhum registro encontrado/);
});

test("date fields use the administrative style and keep ISO submission with Brazilian display", () => {
  const { default: DateInput } = loadComponent(
    "src/components/form/inputs/DateInput.tsx",
  );
  const html = renderToStaticMarkup(
    React.createElement(DateInput, {
      label: "Data de vigência",
      name: "data",
      value: "2026-11-06",
      onChange() {},
    }),
  );
  assert.match(html, /data-input-variant="white"/);
  assert.match(html, /autocomplete="off"/i);
  assert.match(html, /value="06\/11\/2026"/);
  assert.match(html, /type="hidden"[^>]*name="data"[^>]*value="2026-11-06"/);
});

test("transport and boarding sections have real Next.js routes", () => {
  const routes = [
    "transportes",
    "transportes/calendario",
    "transportes/recursos",
    "transportes/linhas/nova",
    "transportes/linhas/[id]",
    "embarques",
    "embarques/presencas",
    "embarques/ocorrencias",
    "embarques/dispositivos",
    "administracao",
  ];
  for (const route of routes) {
    assert.equal(
      fs.existsSync(
        path.resolve(__dirname, "../src/app/(dashboard)", route, "page.tsx"),
      ),
      true,
      `${route} has a page`,
    );
  }
});

test("explicit dark date fields preserve their style and constraints", () => {
  const { default: DateInput } = loadComponent(
    "src/components/form/inputs/DateInput.tsx",
  );
  const html = renderToStaticMarkup(
    React.createElement(DateInput, {
      label: "Data",
      variant: "dark",
      value: "2026-11-06",
      disabled: true,
      min: "2026-01-01",
      max: "2026-12-31",
      onChange() {},
    }),
  );
  assert.match(html, /data-input-variant="dark"/);
  assert.match(html, /disabled=""/);
  assert.match(html, /value="06\/11\/2026"/);
});

test("compact record actions retain accessible names and tooltips", () => {
  const { default: TableActionButton } = loadComponent(
    "src/components/table/TableActionButton.tsx",
  );
  const html = renderToStaticMarkup(
    React.createElement(TableActionButton, {
      ariaLabel: "Editar registro",
      tooltip: "Editar",
      variant: "secondary",
      icon: React.createElement("svg"),
    }),
  );
  assert.match(html, /aria-label="Editar registro"/);
  assert.match(html, /title="Editar"/);
  assert.match(html, /type="button"/);
});

test("optional relationships allow clearing an existing selection", () => {
  const { TransporteLinhaField } = loadComponent(
    "src/components/ui/transportes/TransporteReferenceField.tsx",
  );
  const html = renderToStaticMarkup(
    React.createElement(TransporteLinhaField, {
      field: { key: "linha_id", label: "Linha", required: false },
      value: "4",
      onChange() {},
    }),
  );
  assert.match(html, /<option value="">Sem seleção<\/option>/);
  assert.match(html, /Linha Centro/);
});

test("institution links display the names of the lines", () => {
  const { TransporteLinhasVinculadas } = loadComponent(
    "src/components/ui/transportes/TransporteReferenceField.tsx",
  );
  const html = renderToStaticMarkup(
    React.createElement(TransporteLinhasVinculadas, {
      value: [4, 7],
    }),
  );
  assert.equal(html, "Linha Centro, Linha indisponível");
});
