const assert = require("node:assert/strict");
const { join } = require("node:path");
const { chromium } = require(
  process.env.UNIBUS_PLAYWRIGHT_MODULE || "playwright",
);

const base = new URL(
  process.env.UNIBUS_TEST_BASE_URL || "http://localhost:3000",
);
assert.ok(["localhost", "127.0.0.1"].includes(base.hostname));
const widths = [1920, 1440, 1366, 1280, 1024, 768, 430, 375];
const routes = new Map([
  ["/", "Dashboard"],
  ["/transportes", "Gestão do transporte"],
  ["/transportes/calendario", "Calendário geral"],
  ["/transportes/recursos", "Recursos compartilhados"],
  ["/transportes/recursos/veiculos", "Veículos"],
  ["/transportes/recursos/pontos-de-embarque", "Pontos de embarque"],
  ["/transportes/linhas/nova", "Nova linha"],
  ["/transportes/linhas/1", "Linha Campus Central"],
  ["/embarques", "Embarques e presenças"],
  ["/embarques/presencas", "Presenças registradas"],
  ["/embarques/dispositivos", "Dispositivos autorizados"],
  ["/embarques/ocorrencias", "Ocorrências e revisões"],
  ["/administracao", "Administração"],
  ["/administracao/cargos", "Administração"],
  ["/administracao/instituicoes", "Administração"],
  ["/administracao/auditoria", "Administração"],
  ["/recadastramento", "Recadastramento"],
  ["/recadastramento/periodos", "Recadastramento"],
  ["/recadastramento/solicitacoes", "Recadastramento"],
  ["/solicitacoes", "Solicitações"],
  ["/estudantes", "Estudantes"],
  ["/perfil", "Meu perfil"],
  ["/perfil?secao=seguranca", "Meu perfil"],
  ["/usuarios", "Usuários"],
]);
const permissions = [
  "dashboard.view",
  "linhas.view",
  "linhas.write",
  "estudantes.view",
  "estudantes.write",
  "veiculos.view",
  "veiculos.write",
  "viagens.view",
  "viagens.write",
  "geocercas.view",
  "geocercas.write",
  "presencas.view",
  "presencas.analise",
  "dispositivos.view",
  "dispositivos.analise",
  "auditoria.view",
  "users.view",
  "users.write",
  "roles.view",
  "roles.write",
  "instituicoes.write",
  "instituicoes.delete",
  "periodos.view",
  "periodos.write",
  "solicitacoes.view",
  "solicitacoes.analise",
  "inscricoes.view",
  "inscricoes.analise",
];
const line = {
  id: 1,
  name: "Linha Campus Central",
  max_capacity: 30,
  ocupacao: 5,
};
const vehicle = {
  id: 2,
  identificacao: "Van Campus",
  placa: "ABC1D23",
  ativo: true,
};
const point = {
  id: 4,
  nome: "Ponto Campus",
  latitude: -23.6,
  longitude: -45.4,
  raio_metros: 100,
  ativo: true,
};
const trip = {
  id: 3,
  linha: line,
  veiculo: vehicle,
  data: "2026-12-14",
  sentido: "Ida",
  horario_saida: "08:00",
  status: "Programada",
};
const student = {
  id: 8,
  name: "Estudante Campus",
  course: "Análise e Desenvolvimento de Sistemas",
  status: "Aprovado",
  situacao: "Ativo",
};
const institution = {
  id: 18,
  name: "Universidade do Campus Central",
  linhas_ids: [1],
};
const period = {
  id: 10,
  ano: 2026,
  semestre: 2,
  referencia: "2026.2",
  data_inicio: "2026-12-01",
  data_fim: "2026-12-30",
  status: "Aberto",
};
const application = {
  ...student,
  name: "Inscrição Campus",
  status: "Pendente",
  instituicoes: [],
};
const recadastroRows = Array.from({ length: 46 }, (_, index) => ({
  id: 46 - index,
  estudante: { ...student, name: `${student.name} ${46 - index}` },
  periodo: period,
  status: "Em analise",
  documentos: [],
  enviada_em: "2026-12-12T14:00:00Z",
}));
const requests = [];

async function assertDescription(heading) {
  const description = await heading.evaluate((element) => {
    const next = element.nextElementSibling;
    return next?.matches("p") ? next.textContent.trim() : "";
  });
  assert.ok(description, "O título da página deve ter um subtítulo.");
}

function paginated(data, page, total = data.length, perPage = 15) {
  return {
    data,
    meta: {
      current_page: page,
      last_page: Math.max(1, Math.ceil(total / perPage)),
      total,
      per_page: perPage,
      from: data.length ? (page - 1) * perPage + 1 : null,
      to: data.length ? (page - 1) * perPage + data.length : null,
    },
  };
}

async function assertPageSegments(segments) {
  return segments
    .evaluate((group) => {
      const style = getComputedStyle(group);
      const items = [...group.children].filter(
        (item) => item.getClientRects().length,
      );
      const boxes = items.map((item) => item.getBoundingClientRect());
      const active = items.find(
        (item) => item.getAttribute("aria-current") === "page",
      );
      return {
        frame: [style.padding, style.borderWidth, style.borderRadius],
        background: style.backgroundColor,
        widths: boxes.map(({ width }) => width),
        height: group.getBoundingClientRect().height,
        gaps: boxes.slice(1).map((box, index) => box.left - boxes[index].right),
        innerBorders: items.map((item) => getComputedStyle(item).borderWidth),
        innerRadii: items.map((item) => getComputedStyle(item).borderRadius),
        activeShadow: getComputedStyle(active).boxShadow,
      };
    })
    .then((geometry) => {
      assert.deepEqual(geometry.frame, ["1px", "0px", "8px"]);
      assert.equal(geometry.background, "rgb(203, 213, 225)");
      assert.match(geometry.activeShadow, /rgb\(6, 59, 97\) 0px 0px 0px 1px/);
      assert.equal(geometry.height, 40);
      assert.ok(geometry.gaps.every((gap) => gap === 1));
      assert.ok(geometry.innerBorders.every((border) => border === "0px"));
      assert.ok(geometry.innerRadii.every((radius) => radius === "0px"));
      return geometry;
    });
}

async function measure(scope, width) {
  const fields = await scope
    .locator(
      'input:not([type="hidden"]):not([type="checkbox"]), button[aria-haspopup="listbox"], textarea',
    )
    .evaluateAll((elements) =>
      elements.flatMap((element) => {
        const { width, height, left, right } = element.getBoundingClientRect();
        if (width <= 3 || height === 0) return [];
        return [
          {
            label:
              element.getAttribute("aria-label") ||
              element.labels?.[0]?.textContent ||
              element.textContent,
            width: Math.round(width),
            height: Math.round(height),
            left,
            right,
            computedWidth: getComputedStyle(element).width,
          },
        ];
      }),
    );
  for (const field of fields) {
    assert.ok(
      field.left >= -1 && field.right <= width + 1,
      JSON.stringify(field),
    );
  }
  return fields.map(({ label, width, height, computedWidth }) => [
    label,
    width,
    height,
    computedWidth,
  ]);
}

async function run() {
  const browser = await chromium.launch({
    executablePath:
      process.env.UNIBUS_BROWSER_EXECUTABLE ||
      (process.platform === "win32"
        ? "C:/Program Files/Google/Chrome/Application/chrome.exe"
        : undefined),
  });
  try {
    const page = await browser.newPage({
      locale: "pt-BR",
      serviceWorkers: "block",
      viewport: { width: 1440, height: 900 },
    });
    page.setDefaultTimeout(12000);
    const errors = [];
    let canListUsers = true;
    let limitedPermissions;
    let authenticated = true;
    const periods = [period];
    const periodSubmissions = [];
    let waitForRecadastro;
    page.on("pageerror", (error) => errors.push(error.message));
    await page.route("**/*", async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin === base.origin && !url.pathname.startsWith("/api/"))
        return route.continue();
      if (!["localhost", "127.0.0.1"].includes(url.hostname))
        return route.abort();
      const endpoint = url.pathname.replace(/^\/api/, "");
      const headers = {
        "access-control-allow-origin": base.origin,
        "access-control-allow-credentials": "true",
        "access-control-allow-headers": "*",
        "access-control-allow-methods": "GET,POST,OPTIONS",
      };
      if (request.method() === "OPTIONS")
        return route.fulfill({ status: 204, headers });
      if (endpoint === "/reecadastro/periodos" && request.method() === "POST") {
        const payload = request.postDataJSON();
        periodSubmissions.push(payload);
        if (
          periods.some(
            ({ ano, semestre }) =>
              ano === payload.ano && semestre === payload.semestre,
          )
        ) {
          return route.fulfill({
            status: 422,
            headers,
            json: {
              errors: {
                semestre: [
                  "Já existe um período de recadastro para este ano e semestre.",
                ],
              },
            },
          });
        }
        const created = {
          ...payload,
          id: 11,
          referencia: `${payload.ano}.${payload.semestre}`,
          status: "Fechado",
        };
        periods.push(created);
        return route.fulfill({ status: 201, headers, json: { data: created } });
      }
      if (request.method() !== "GET") return route.abort();
      if (endpoint === "/me" && !authenticated)
        return route.fulfill({ status: 401, headers, json: {} });
      const query = url.searchParams.get("search") ?? "";
      const number = Number(url.searchParams.get("page") ?? 1);
      const perPage = Number(url.searchParams.get("per_page") ?? 15);
      requests.push({ endpoint, query, number, params: url.searchParams });
      if (endpoint === "/reecadastro/solicitacoes") {
        await waitForRecadastro;
        const search = url.searchParams.get("busca");
        const status = url.searchParams.get("status");
        const periodId = url.searchParams.get("periodo_id");
        const matches = recadastroRows.filter(
          (row) =>
            (!search || row.estudante.name.includes(search)) &&
            (!status || row.status === status) &&
            (!periodId || String(row.periodo.id) === periodId),
        );
        const rows = matches.slice((number - 1) * 10, number * 10);
        return route.fulfill({
          headers,
          json: rows.length
            ? paginated(rows, number, matches.length, 10)
            : { message: "Nenhuma solicitação de recadastro cadastrada" },
        });
      }
      const collections = {
        "/linha": { data: [line] },
        "/veiculos": { data: [vehicle] },
        "/pontos-embarque": { data: [point] },
        "/curso": { data: [{ id: 1, name: student.course }] },
        "/reecadastro/periodos": { data: periods },
        "/inscricoes": { data: [application] },
        "/presencas": paginated(
          [
            {
              id: 1,
              estudante: student,
              viagem: trip,
              metodo: "Manual",
              registrada_em: "2026-12-14T11:00:00Z",
            },
          ],
          number,
          16,
          perPage,
        ),
        "/auditoria": paginated(
          [
            {
              id: 1,
              created_at: "2026-12-14T11:00:00Z",
              user: { name: "Equipe Simulada" },
              acao: "presenca.manual",
            },
          ],
          number,
          16,
          perPage,
        ),
        "/roles": { data: [{ id: 1, title: "Gestor" }] },
        "/me/sessions": [],
        "/me/institutions": [],
        "/estudantes": paginated(
          query === "Inexistente" ? [] : [student],
          number,
          query === "Campus" ? 16 : Number(query !== "Inexistente"),
        ),
        "/estudantes/8": { data: student },
        "/viagens": paginated(
          !query || query === "Campus" ? [trip] : [],
          number,
        ),
        "/viagens/3": { data: trip },
        "/instituicao": paginated(
          query === "Inexistente" ? [] : [institution],
          number,
          query === "Campus" ? 16 : Number(query !== "Inexistente"),
          perPage,
        ),
        "/instituicao/18": { data: institution },
        "/dashboard": {
          data: {
            estudantes: {
              ativos: 5,
              inativos: 1,
              aprovados: 5,
              recusados: 0,
              lista_de_espera: 0,
              total: 6,
              sem_linha: 0,
            },
            inscricoes: {
              em_analise: 2,
              incompletas: 1,
              aprovadas: 5,
              rejeitadas: 0,
              total: 8,
            },
            recadastro: {
              periodo: period,
              em_analise: 1,
              pendencias: 0,
              ausentes: 2,
            },
            linhas: {
              total: 1,
              capacidade_total: 30,
              ocupacao_total: 5,
              lista: [{ ...line, vagas_restantes: 25 }],
            },
          },
        },
        "/presencas/indicadores": {
          data: {
            periodo: { de: "2026-12-01", ate: "2026-12-14" },
            presencas_por_linha: [],
            presencas_por_dia: [],
            negadas_por_motivo: [],
            revisoes: {},
            gps: {},
          },
        },
        "/me": {
          id: 99,
          name: "Equipe Simulada",
          roles: ["gestor"],
          permissions:
            limitedPermissions ??
            (canListUsers
              ? permissions
              : permissions.filter(
                  (permission) => permission !== "users.view",
                )),
        },
      };
      return route.fulfill({
        headers,
        json: collections[endpoint] ?? { data: [] },
      });
    });

    const open = async (path) => {
      await page.goto(new URL(path, base).href);
      const heading = page.getByRole("heading", {
        level: 1,
        name: routes.get(path),
        exact: true,
      });
      await heading.waitFor();
      await page.waitForLoadState("networkidle");
      assert.deepEqual(errors, [], path);
      assert.equal(
        await page.getByRole("heading", { level: 1 }).count(),
        1,
        path,
      );
      await assertDescription(heading);
      assert.deepEqual(
        await heading.evaluate((element) => {
          const style = getComputedStyle(element);
          return [style.fontSize, style.fontWeight];
        }),
        ["24px", "700"],
        path,
      );
    };

    for (const path of routes.keys()) {
      await open(path);
      assert.equal(
        await page.getByRole("navigation", { name: "Localização" }).count(),
        0,
        path,
      );
      const snapshots = {};
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        await page.evaluate(async () => {
          await new Promise((done) =>
            requestAnimationFrame(() => requestAnimationFrame(done)),
          );
          await Promise.allSettled(
            document
              .getAnimations()
              .filter(
                (animation) => animation.transitionProperty === "padding-left",
              )
              .map((animation) => animation.finished),
          );
        });
        snapshots[width] = await measure(page.locator("main"), width);
        if (
          process.env.UNIBUS_AUDIT_SCREENSHOTS &&
          [375, 1366].includes(width)
        ) {
          const routeName = path.replace(/[^a-z0-9]+/gi, "-");
          await page.screenshot({
            path: join(
              process.env.UNIBUS_AUDIT_SCREENSHOTS,
              `${routeName}-${width}.png`,
            ),
          });
        }
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth + 1,
          ),
          `Overflow em ${path} a ${width}px`,
        );
      }
      console.log(JSON.stringify({ path, measurements: snapshots }));
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    const activeTab = async (title, href, label) => {
      await page.waitForURL(new URL(href, base).href);
      const navigation = page.getByRole("navigation", {
        name: title,
        exact: true,
      });
      const current = navigation.locator('a[aria-current="page"]');
      await current.waitFor();
      assert.equal(await current.count(), 1);
      assert.equal(await current.textContent(), label);
      assert.equal(await current.getAttribute("href"), href);
      return navigation;
    };

    await open("/transportes");
    const originalTabClass = await page
      .getByRole("navigation", { name: "Gestão do transporte" })
      .locator('a[aria-current="page"]')
      .getAttribute("class");
    for (const [title, entry, tabs] of [
      ["Recadastramento", "/recadastramento", ["Períodos", "Solicitações"]],
      [
        "Administração",
        "/administracao",
        ["Cargos", "Instituições", "Auditoria"],
      ],
    ]) {
      await open("/");
      await page
        .locator("aside")
        .getByRole("link", { name: title, exact: true })
        .click();
      const rootHref = `${entry}/${title === "Recadastramento" ? "periodos" : "cargos"}`;
      const navigation = await activeTab(title, rootHref, tabs[0]);
      assert.equal(
        await navigation
          .locator('a[aria-current="page"]')
          .getAttribute("class"),
        originalTabClass,
      );
      assert.equal(await navigation.getByRole("link").count(), tabs.length);
      const persistent =
        title === "Administração" ? await navigation.elementHandle() : null;
      for (const label of tabs.slice(1)) {
        const link = navigation.getByRole("link", { name: label });
        const href = await link.getAttribute("href");
        await link.click();
        await activeTab(title, href, label);
        if (persistent) {
          assert.equal(
            await persistent.evaluate((element) => element.isConnected),
            true,
          );
        }
        await page.goBack();
        await activeTab(title, rootHref, tabs[0]);
      }
      await page.goBack();
      await page.waitForURL(base.href);
    }

    for (const [title, href, label] of [
      ["Recadastramento", "/recadastramento/periodos", "Períodos"],
      ["Recadastramento", "/recadastramento/solicitacoes", "Solicitações"],
      ["Administração", "/administracao/cargos", "Cargos"],
      ["Administração", "/administracao/instituicoes", "Instituições"],
      ["Administração", "/administracao/auditoria", "Auditoria"],
    ]) {
      await open(href);
      await activeTab(title, href, label);
    }

    await open("/administracao/cargos");
    await page.getByRole("button", { name: "Cadastrar", exact: true }).click();
    await page
      .getByRole("dialog", { name: "Cadastrar: Cargos" })
      .getByLabel("Nome do cargo")
      .waitFor();

    await open("/recadastramento/periodos");
    const newPeriod = page.getByRole("button", { name: "Novo período" });
    const periodDialog = page.getByRole("dialog", { name: "Novo período" });
    const ano = periodDialog.getByRole("spinbutton", { name: /^Ano\b/ });
    const semestre = periodDialog.getByRole("button", { name: "Semestre" });
    const inicio = periodDialog.getByLabel("Data de início");
    const fim = periodDialog.getByLabel("Data de fim");
    const observacoes = periodDialog.getByLabel("Observações");
    const savePeriod = periodDialog.getByRole("button", {
      name: "Criar período",
    });
    const header = page
      .getByRole("heading", { name: "Recadastramento", level: 1 })
      .locator("xpath=ancestor::header");
    assert.equal(
      await header.getByRole("button", { name: "Atualizar" }).count(),
      1,
    );
    assert.equal(
      await header.getByRole("button", { name: "Novo período" }).count(),
      1,
    );
    assert.equal(
      await page.getByRole("spinbutton", { name: /^Ano\b/ }).count(),
      0,
    );
    await page.getByRole("button", { name: "Visualizar em lista" }).click();
    await newPeriod.click();
    assert.equal(
      await periodDialog.locator("form").getAttribute("autocomplete"),
      "off",
    );
    for (const [field, name] of [
      [inicio, "data_inicio"],
      [fim, "data_fim"],
    ]) {
      assert.equal(await field.getAttribute("autocomplete"), "off");
      assert.ok((await field.getAttribute("id")).startsWith(name));
      assert.equal(
        await periodDialog
          .locator(`input[type="hidden"][name="${name}"]`)
          .count(),
        1,
      );
    }
    for (const width of [1440, 430]) {
      await page.setViewportSize({ width, height: 900 });
      const [anoBox, semestreBox, inicioBox, fimBox, obsBox] =
        await Promise.all(
          [ano, semestre, inicio, fim, observacoes].map((field) =>
            field.boundingBox(),
          ),
        );
      assert.equal(anoBox.width, 112);
      assert.equal(semestreBox.width, 150);
      assert.equal(semestreBox.x - (anoBox.x + anoBox.width), 12);
      assert.equal(anoBox.y, semestreBox.y);
      assert.equal(anoBox.x, obsBox.x);
      assert.equal(inicioBox.width, 160);
      assert.equal(fimBox.width, 160);
      assert.equal(fimBox.x - (inicioBox.x + inicioBox.width), 12);
      assert.equal(inicioBox.y, fimBox.y);
      assert.equal(obsBox.height, 80);
      if (width === 1440) {
        assert.equal(anoBox.y, inicioBox.y);
        assert.equal(inicioBox.x - (semestreBox.x + semestreBox.width), 12);
        assert.equal(obsBox.width, fimBox.x + fimBox.width - anoBox.x);
      } else {
        assert.equal(anoBox.x, inicioBox.x);
        assert.equal(inicioBox.y - (anoBox.y + anoBox.height), 12);
      }
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await ano.fill("2100");
    const aumentarAno = periodDialog.getByRole("button", {
      name: "Aumentar Ano",
      exact: true,
    });
    const diminuirAno = periodDialog.getByRole("button", {
      name: "Diminuir Ano",
      exact: true,
    });
    assert.equal(await aumentarAno.isDisabled(), true);
    await diminuirAno.click();
    assert.equal(await ano.inputValue(), "2099");
    await aumentarAno.click();
    assert.equal(await ano.inputValue(), "2100");
    await ano.fill("2000");
    assert.equal(await diminuirAno.isDisabled(), true);
    await ano.press("ArrowUp");
    assert.equal(await ano.inputValue(), "2001");
    await ano.fill("2026.5");
    assert.equal(await ano.inputValue(), "2001");
    await ano.fill("1999");
    await ano.press("Tab");
    await periodDialog
      .getByText("Informe um valor maior ou igual a 2000.")
      .waitFor();
    assert.equal(
      await ano.evaluate((element) => element.validity.customError),
      true,
    );

    await fim.click();
    const periodCalendar = periodDialog.getByRole("dialog", {
      name: "Selecionar data",
    });
    await periodCalendar.waitFor();
    const popoverBox = await periodCalendar.boundingBox();
    const dateBox = await fim.boundingBox();
    const footerBox = await periodDialog.locator("footer").boundingBox();
    assert.ok(
      popoverBox.y >= 16 && popoverBox.y + popoverBox.height <= dateBox.y - 7,
    );
    assert.ok(popoverBox.y + popoverBox.height < footerBox.y);
    assert.equal(
      await periodCalendar.evaluate((element) =>
        element.matches(":popover-open"),
      ),
      true,
    );
    await periodCalendar
      .getByRole("button", { name: /^[A-ZÀ-Ú][a-zà-ú]+ \d{4}$/ })
      .click();
    const calendarYear = periodCalendar.getByRole("spinbutton", {
      name: "Ano do calendário",
    });
    await calendarYear.fill("-");
    await periodCalendar
      .getByRole("button", { name: "Janeiro", exact: true })
      .click();
    await periodCalendar
      .getByRole("button", { name: /^Janeiro \d{4}$/ })
      .click();
    const maxCalendarYear = await calendarYear.getAttribute("aria-valuemax");
    await calendarYear.fill(maxCalendarYear);
    assert.equal(
      await periodCalendar
        .getByRole("button", { name: "Aumentar Ano do calendário" })
        .isDisabled(),
      true,
    );
    await periodCalendar
      .getByRole("button", { name: "Diminuir Ano do calendário" })
      .click();
    assert.equal(
      await calendarYear.inputValue(),
      String(Number(maxCalendarYear) - 1),
    );
    await calendarYear.press("Escape");
    await periodCalendar.waitFor({ state: "hidden" });
    await fim.click();
    await periodCalendar.getByRole("button", { name: "Hoje" }).click();
    assert.match(await fim.inputValue(), /^\d{2}\/\d{2}\/\d{4}$/);
    await page.keyboard.press("Escape");
    await periodDialog.waitFor({ state: "hidden" });
    assert.equal(
      await newPeriod.evaluate((button) => document.activeElement === button),
      true,
    );
    await page.setViewportSize({ width: 375, height: 900 });
    await newPeriod.click();
    await periodDialog.waitFor();
    await measure(periodDialog, 375);
    const anoBox = await ano.boundingBox();
    const semestreBox = await semestre.boundingBox();
    const inicioBox = await inicio.boundingBox();
    const fimBox = await fim.boundingBox();
    assert.equal(anoBox.y, semestreBox.y);
    assert.equal(anoBox.height, semestreBox.height);
    assert.equal(inicioBox.x, fimBox.x);
    assert.equal(fimBox.y - (inicioBox.y + inicioBox.height), 12);
    if (process.env.UNIBUS_AUDIT_SCREENSHOTS) {
      await page.screenshot({
        path: join(
          process.env.UNIBUS_AUDIT_SCREENSHOTS,
          "novo-periodo-375.png",
        ),
      });
    }
    await fim.click();
    const mobileCalendar = await periodCalendar.boundingBox();
    const mobileFooter = await periodDialog.locator("footer").boundingBox();
    assert.ok(mobileCalendar.x >= 16);
    assert.ok(mobileCalendar.x + mobileCalendar.width <= 375 - 16);
    assert.ok(mobileCalendar.y + mobileCalendar.height < mobileFooter.y);
    await fim.press("Escape");
    await periodCalendar.waitFor({ state: "hidden" });
    await savePeriod.click();
    await periodDialog.getByText("Informe uma data inicial válida.").waitFor();
    await ano.fill("2026");
    await semestre.click();
    await periodDialog.getByRole("option", { name: "2º semestre" }).click();
    await inicio.fill("10/07/2026");
    await fim.fill("09/07/2026");
    await savePeriod.click();
    await periodDialog
      .getByText("A data final deve ser igual ou posterior à inicial.")
      .waitFor();
    assert.equal(periodSubmissions.length, 0);
    await fim.fill("31/07/2026");
    await fim.fill("31/02/2026");
    await savePeriod.click();
    await periodDialog.getByText("Informe uma data final válida.").waitFor();
    assert.equal(periodSubmissions.length, 0);
    await fim.fill("31/07/2026");
    await observacoes.fill("Período criado pelo modal");
    await savePeriod.click();
    await periodDialog
      .getByRole("alert")
      .filter({ hasText: "Já existe um período" })
      .waitFor();
    assert.equal(await observacoes.inputValue(), "Período criado pelo modal");
    assert.equal(await fim.inputValue(), "31/07/2026");
    await ano.fill("2027");
    await savePeriod.click();
    await periodDialog.waitFor({ state: "hidden" });
    await page.getByText("Período criado com sucesso.").waitFor();
    await page.getByRole("heading", { name: "2027.2" }).waitFor();
    assert.deepEqual(periodSubmissions.at(-1), {
      ano: 2027,
      semestre: 2,
      data_inicio: "2026-07-10",
      data_fim: "2026-07-31",
      observacoes: "Período criado pelo modal",
    });
    assert.equal(
      await page
        .getByRole("button", { name: "Visualizar em lista" })
        .getAttribute("aria-pressed"),
      "true",
    );
    await page
      .getByRole("article")
      .filter({ hasText: "2027.2" })
      .getByRole("button", { name: "Editar prazo" })
      .click();
    const editPeriod = page.getByRole("dialog", {
      name: "Editar período de recadastro",
    });
    assert.equal(
      await editPeriod.getByRole("spinbutton", { name: /^Ano\b/ }).inputValue(),
      "2027",
    );
    await editPeriod.getByRole("button", { name: "Cancelar" }).click();
    await page.setViewportSize({ width: 1440, height: 900 });

    await open("/");
    await page
      .getByRole("link", { name: /Recadastros aguardando análise/ })
      .click();
    await page.waitForURL("**/recadastramento/solicitacoes");
    await page
      .getByRole("heading", { name: "Recadastramento", level: 1 })
      .waitFor();
    await page
      .getByRole("searchbox", { name: "Buscar por estudante ou CPF" })
      .waitFor();
    await page
      .getByRole("button", { name: "Analisar", exact: true })
      .first()
      .click();
    await page.getByRole("dialog", { name: "Homologar recadastro" }).waitFor();

    await open("/recadastramento/solicitacoes");
    const recadastro = page.locator("main");
    const recadastroPagination = recadastro.getByRole("navigation", {
      name: "Paginação",
    });
    const size = recadastroPagination.getByRole("button", {
      name: "Por página",
    });
    const previous = recadastroPagination.getByRole("button", {
      name: "Página anterior",
    });
    const next = recadastroPagination.getByRole("button", {
      name: "Próxima página",
    });
    const active = recadastroPagination.locator('[aria-current="page"]');
    const recadastroSegments = next.locator("..");
    const search = recadastro.getByRole("searchbox", {
      name: "Buscar por estudante ou CPF",
    });
    const status = recadastro.getByRole("button", {
      name: "Filtrar solicitações por status",
    });
    const periodFilter = recadastro.getByRole("button", {
      name: "Filtrar solicitações por período",
    });
    await search.fill("Campus");
    await status.click();
    await recadastro
      .getByRole("option", { name: "Em análise", exact: true })
      .click();
    await periodFilter.click();
    await recadastro
      .getByRole("option", { name: period.referencia, exact: true })
      .click();

    const assertRecadastroPage = async (perPage, pageNumber, total = 46) => {
      const start = (pageNumber - 1) * perPage;
      const end = Math.min(start + perPage, total);
      await recadastro
        .getByText(`Mostrando ${start + 1} até ${end} de ${total} resultados`, {
          exact: true,
        })
        .waitFor();
      const expected =
        total === 1
          ? recadastroRows.slice(0, 1)
          : recadastroRows.slice(start, end);
      assert.deepEqual(
        await recadastro
          .getByRole("heading", { level: 3, name: /Estudante Campus/ })
          .allTextContents(),
        expected.map((row) => row.estudante.name),
      );
      assert.equal(await size.textContent(), String(perPage));
      assert.equal(await size.isEnabled(), true);
      if (total > perPage) {
        assert.equal(await active.textContent(), String(pageNumber));
        assert.deepEqual(
          await active.evaluate(async (button) => {
            const style = getComputedStyle(button);
            await Promise.allSettled(
              button.getAnimations().map((animation) => animation.finished),
            );
            return [style.backgroundColor, style.color];
          }),
          ["rgb(6, 59, 97)", "rgb(255, 255, 255)"],
        );
        assert.equal(await previous.isDisabled(), pageNumber === 1);
        assert.equal(await next.isDisabled(), end === total);
      }
    };

    const selectRecadastroSize = async (perPage) => {
      await size.click();
      assert.deepEqual(
        await recadastroPagination.getByRole("option").allTextContents(),
        ["10", "15", "20", "30"],
      );
      await recadastroPagination
        .getByRole("option", { name: String(perPage), exact: true })
        .click();
    };

    await assertRecadastroPage(10, 1);
    const geometry = await assertPageSegments(recadastroSegments);
    const secondPage = recadastroPagination.getByRole("button", {
      name: "2",
      exact: true,
    });
    await secondPage.hover();
    await page.waitForFunction(() => {
      const hovered = document.querySelector(
        'nav[aria-label="Paginação"] button:hover',
      );
      return (
        hovered &&
        getComputedStyle(hovered).backgroundColor === "rgb(241, 245, 249)"
      );
    });
    await active.press("Tab");
    assert.deepEqual(
      await secondPage.evaluate((button) => {
        const style = getComputedStyle(button);
        return [
          button.matches(":focus-visible"),
          style.outlineWidth,
          style.outlineOffset,
        ];
      }),
      [true, "2px", "-2px"],
    );
    assert.deepEqual(await assertPageSegments(recadastroSegments), geometry);
    await secondPage.press("Enter");
    await assertRecadastroPage(10, 2);
    assert.deepEqual(await assertPageSegments(recadastroSegments), geometry);

    const filteredRequestStart = requests.length;
    await selectRecadastroSize(15);
    await assertRecadastroPage(15, 1);
    await next.click();
    await assertRecadastroPage(15, 2);
    await selectRecadastroSize(20);
    await assertRecadastroPage(20, 1);
    await selectRecadastroSize(30);
    await assertRecadastroPage(30, 1);
    await next.click();
    await assertRecadastroPage(30, 2);
    await previous.click();
    await assertRecadastroPage(30, 1);
    assert.deepEqual(
      requests
        .slice(filteredRequestStart)
        .filter(({ endpoint }) => endpoint === "/reecadastro/solicitacoes")
        .map(({ number, params }) => [
          number,
          params.get("busca"),
          params.get("status"),
          params.get("periodo_id"),
          params.has("per_page"),
        ]),
      [1, 2, 2, 3, 1, 2, 1, 2, 3, 4, 5].map((number) => [
        number,
        "Campus",
        "Em analise",
        String(period.id),
        false,
      ]),
    );

    let finishRefresh;
    waitForRecadastro = new Promise((resolve) => {
      finishRefresh = resolve;
    });
    await recadastro
      .getByRole("button", { name: "Atualizar", exact: true })
      .click();
    await recadastro
      .getByText("Atualizando registros…", { exact: true })
      .waitFor();
    assert.equal(await size.isEnabled(), true);
    finishRefresh();
    await recadastro
      .getByText("Atualizando registros…", { exact: true })
      .waitFor({ state: "hidden" });

    await selectRecadastroSize(10);
    await assertRecadastroPage(10, 1);
    if (process.env.UNIBUS_AUDIT_SCREENSHOTS) {
      await recadastroPagination.screenshot({
        path: join(
          process.env.UNIBUS_AUDIT_SCREENSHOTS,
          "recadastro-paginacao-1440.png",
        ),
      });
      await page.setViewportSize({ width: 375, height: 900 });
      await assertPageSegments(recadastroSegments);
      await recadastroPagination.screenshot({
        path: join(
          process.env.UNIBUS_AUDIT_SCREENSHOTS,
          "recadastro-paginacao-375.png",
        ),
      });
      await page.setViewportSize({ width: 1440, height: 900 });
    }
    await search.fill("Campus 46");
    await assertRecadastroPage(10, 1, 1);
    assert.equal(await next.count(), 0);
    await selectRecadastroSize(30);
    await assertRecadastroPage(30, 1, 1);
    await search.fill("Inexistente");
    await recadastro
      .getByText("Nenhuma solicitação encontrada", { exact: true })
      .waitFor();
    assert.equal(await recadastroPagination.count(), 0);

    await open("/transportes");
    assert.ok(
      (
        await page
          .getByRole("searchbox", { name: "Pesquisar linha" })
          .boundingBox()
      ).width <= 384,
    );
    await open("/transportes/calendario");
    const dates = page.locator('main input[aria-haspopup="dialog"]');
    const first = await dates.first().boundingBox();
    const second = await dates.nth(1).boundingBox();
    assert.equal(first.width, 160);
    assert.equal(first.height, 40);
    assert.equal(first.y, second.y);
    await page
      .getByRole("button", { name: "Gerar viagens", exact: true })
      .click();
    const dialog = page.getByRole("dialog", { name: "Gerar viagens" });
    const date = dialog.locator('input[aria-haspopup="dialog"]').first();
    assert.equal((await date.boundingBox()).width, 160);
    await date.click();
    const calendar = page.getByRole("dialog", { name: "Selecionar data" });
    assert.equal((await calendar.boundingBox()).width, 288);
    await calendar.getByRole("button", { name: "Hoje", exact: true }).click();
    assert.match(await date.inputValue(), /^\d{2}\/\d{2}\/\d{4}$/);
    assert.match(
      await dialog.locator('input[name="de"]').inputValue(),
      /^\d{4}-\d{2}-\d{2}$/,
    );
    console.log(
      JSON.stringify({
        modal: "Gerar viagens",
        measurements: await measure(dialog, 1440),
      }),
    );
    if (process.env.UNIBUS_FORM_SCREENSHOT) {
      await page.screenshot({ path: process.env.UNIBUS_FORM_SCREENSHOT });
    }

    for (const [resourcePath, title] of [
      ["/transportes/recursos/veiculos", "Veículos"],
      ["/transportes/recursos/pontos-de-embarque", "Pontos de embarque"],
    ]) {
      await open(resourcePath);
      const resource = page.locator("main");
      await resource
        .getByRole("button", { name: "Cadastrar", exact: true })
        .click();
      const resourceDialog = page.getByRole("dialog", {
        name: `Cadastrar: ${title}`,
      });
      console.log(
        JSON.stringify({
          modal: title,
          measurements: await measure(resourceDialog, 1440),
        }),
      );
      await resourceDialog
        .getByRole("button", { name: "Cancelar", exact: true })
        .click();
    }

    const beforeOccurrences = requests.length;
    await open("/embarques/ocorrencias");
    assert.equal(
      await page.getByRole("button", { name: "Presença manual" }).count(),
      0,
    );
    assert.ok(
      requests
        .slice(beforeOccurrences)
        .some(({ endpoint }) => endpoint === "/presencas/tentativas"),
    );
    assert.ok(
      !requests
        .slice(beforeOccurrences)
        .some(({ endpoint }) => endpoint === "/presencas"),
    );
    await page
      .getByRole("navigation", { name: "Embarques e presenças" })
      .getByRole("link", { name: "Presenças registradas" })
      .click();
    await page.waitForURL("**/embarques/presencas");
    const filter = page.locator("main form").first();
    const studentSelect = filter.getByRole("button", {
      name: "Estudante",
      exact: true,
    });
    await studentSelect.click();
    const studentSearch = filter.getByRole("combobox", {
      name: "Pesquisar: estudante",
    });
    await studentSearch.fill("Campus");
    await filter.getByText("Página 1 de 2", { exact: true }).waitFor();
    await filter
      .getByRole("button", { name: "Próxima página", exact: true })
      .click();
    await filter.getByText("Página 2 de 2", { exact: true }).waitFor();
    await studentSearch.press("Enter");
    assert.equal(
      await filter.locator('select[name="estudante_id"]').inputValue(),
      "8",
    );
    await studentSelect.click();
    await studentSearch.fill("Inexistente");
    await filter
      .getByText("Nenhum resultado encontrado.", { exact: true })
      .waitFor();
    await filter
      .getByRole("option", { name: "Sem seleção", exact: true })
      .click();
    assert.equal(
      await filter.locator('select[name="estudante_id"]').inputValue(),
      "",
    );
    assert.ok(
      requests.some(
        ({ endpoint, query, number }) =>
          endpoint === "/estudantes" && query === "Campus" && number === 2,
      ),
    );

    await filter.getByRole("button", { name: "Viagem", exact: true }).click();
    await filter
      .getByRole("combobox", { name: "Pesquisar: viagem" })
      .fill("Campus");
    await filter.getByRole("option", { name: /Linha Campus Central/ }).click();
    await filter.getByRole("button", { name: "Filtrar", exact: true }).click();
    await page.waitForLoadState("networkidle");
    assert.ok(
      requests.some(
        ({ endpoint, params }) =>
          endpoint === "/presencas" && params.get("viagem_id") === "3",
      ),
    );
    await filter.getByRole("button", { name: "Limpar filtros" }).click();
    assert.equal(
      await filter.locator('select[name="viagem_id"]').inputValue(),
      "",
    );
    await page.setViewportSize({ width: 375, height: 800 });
    await page
      .getByRole("button", { name: "Presença manual", exact: true })
      .click();
    const manual = page.getByRole("dialog", {
      name: "Registrar exceção de presença",
    });
    await manual.getByRole("button", { name: "Viagem", exact: true }).click();
    await manual
      .getByRole("combobox", { name: "Pesquisar: viagem" })
      .fill("Campus");
    await manual.getByRole("option", { name: /Linha Campus Central/ }).click();
    assert.equal(
      await manual.locator('select[name="viagem_id"]').inputValue(),
      "3",
    );
    console.log(
      JSON.stringify({
        modal: "Presença manual",
        measurements: await measure(manual, 375),
      }),
    );

    await open("/administracao");
    await page
      .locator("main")
      .getByRole("link", { name: /Instituições/ })
      .click();
    await page.waitForURL("**/administracao/instituicoes");
    const section = page.locator("main");
    const institutionInput = section.getByRole("searchbox", {
      name: "Pesquisar instituição",
    });
    const matched = page.waitForResponse(
      (response) =>
        new URL(response.url()).searchParams.get("search") === "Campus",
    );
    await institutionInput.fill("Campus");
    await matched;
    await section.getByText(new RegExp(institution.name)).waitFor();
    await section.getByRole("button", { name: "Próxima página" }).click();
    await page.waitForLoadState("networkidle");
    assert.ok(
      requests.some(
        ({ endpoint, number, query }) =>
          endpoint === "/instituicao" && number === 2 && query === "Campus",
      ),
    );
    const pagination = section.getByRole("navigation", { name: "Paginação" });
    const perPageSelect = pagination.getByRole("button", {
      name: "Por página",
    });
    assert.equal((await perPageSelect.boundingBox()).height, 40);
    const segments = pagination
      .getByRole("button", { name: "Próxima página" })
      .locator("..");
    await segments.scrollIntoViewIfNeeded();
    await assertPageSegments(segments);
    await perPageSelect.click();
    const newLimit = page.waitForResponse((response) => {
      const url = new URL(response.url());
      return (
        url.pathname.endsWith("/instituicao") &&
        url.searchParams.get("page") === "1" &&
        url.searchParams.get("per_page") === "10"
      );
    });
    await pagination.getByRole("option", { name: "10", exact: true }).click();
    await newLimit;
    await pagination
      .getByRole("button", { name: "Por página" })
      .filter({ hasText: "10" })
      .waitFor();
    if (process.env.UNIBUS_AUDIT_SCREENSHOTS) {
      await pagination.screenshot({
        path: join(process.env.UNIBUS_AUDIT_SCREENSHOTS, "paginacao-375.png"),
      });
    }
    await section
      .getByRole("button", { name: "Detalhes", exact: true })
      .click();
    const details = page.getByRole("dialog", {
      name: "Detalhes: Instituições",
    });
    await details.getByText(institution.name, { exact: true }).waitFor();
    await details.getByText(line.name, { exact: true }).waitFor();
    assert.equal(
      await page.getByLabel("ID da instituição", { exact: true }).count(),
      0,
    );
    await details
      .getByRole("button", { name: "Editar instituição", exact: true })
      .click();
    const editInstitution = page.getByRole("dialog", {
      name: "Editar instituição",
      exact: true,
    });
    assert.equal(
      await editInstitution.getByLabel("Nome", { exact: false }).inputValue(),
      institution.name,
    );
    console.log(
      JSON.stringify({
        modal: "Editar instituição",
        measurements: await measure(editInstitution, 375),
      }),
    );

    await open("/estudantes");
    const searchStudents = page.getByRole("searchbox", {
      name: "Buscar estudantes",
    });
    const studentPageResponse = page.waitForResponse(
      (response) => new URL(response.url()).searchParams.get("q") === "Campus",
    );
    await searchStudents.fill("Campus");
    await studentPageResponse;
    assert.ok(
      requests.some(
        ({ endpoint, params }) =>
          endpoint === "/estudantes" && params.get("q") === "Campus",
      ),
    );
    await page
      .getByRole("button", { name: `Editar ${student.name}`, exact: true })
      .click();
    const editStudent = page.getByRole("dialog");
    await editStudent
      .getByLabel("Data de nascimento", { exact: true })
      .waitFor();
    console.log(
      JSON.stringify({
        modal: "Editar estudante",
        measurements: await measure(editStudent, 375),
      }),
    );

    await open("/solicitacoes");
    const inscricoesPagination = page.getByRole("navigation", {
      name: "Paginação",
    });
    const inscricoesSize = inscricoesPagination.getByRole("button", {
      name: "Por página",
    });
    await inscricoesSize.click();
    await inscricoesPagination
      .getByRole("option", { name: "20", exact: true })
      .click();
    await inscricoesSize.filter({ hasText: "20" }).waitFor();
    await page
      .getByRole("button", {
        name: `Rejeitar ${application.name}`,
        exact: true,
      })
      .click();
    await page
      .getByRole("dialog", { name: "Rejeitar inscrição" })
      .getByLabel("Motivo da rejeição", { exact: false })
      .waitFor();

    await open("/perfil");
    await page.getByRole("button", { name: "Abrir menu do usuário" }).click();
    await page.getByRole("menuitem", { name: "Configurações" }).click();
    await page
      .getByRole("heading", { name: "Segurança", exact: true })
      .waitFor();
    await page.goBack();
    await page
      .getByRole("heading", { name: "Dados pessoais", exact: true })
      .waitFor();

    canListUsers = false;
    await open("/administracao/auditoria");
    const responsible = page.getByLabel("Nome do responsável", { exact: true });
    await responsible.fill("Campus");
    const audit = page.locator("form").filter({ has: responsible });
    const auditResponse = page.waitForResponse(
      (response) =>
        new URL(response.url()).searchParams.get("user_name") === "Campus",
    );
    await audit.getByRole("button", { name: "Filtrar", exact: true }).click();
    await auditResponse;
    const auditPagination = page.getByRole("navigation", { name: "Paginação" });
    await auditPagination.getByRole("button", { name: "Por página" }).click();
    const auditSizeResponse = page.waitForResponse((response) => {
      const url = new URL(response.url());
      return (
        url.pathname.endsWith("/auditoria") &&
        url.searchParams.get("user_name") === "Campus" &&
        url.searchParams.get("per_page") === "20" &&
        url.searchParams.get("page") === "1"
      );
    });
    await auditPagination
      .getByRole("option", { name: "20", exact: true })
      .click();
    await auditSizeResponse;
    await auditPagination
      .getByRole("button", { name: "Por página" })
      .filter({ hasText: "20" })
      .waitFor();

    limitedPermissions = ["solicitacoes.view", "auditoria.view"];
    for (const [title, entry, allowed, label, denied] of [
      [
        "Recadastramento",
        "/recadastramento",
        "/recadastramento/solicitacoes",
        "Solicitações",
        "/recadastramento/periodos",
      ],
      [
        "Administração",
        "/administracao",
        "/administracao/auditoria",
        "Auditoria",
        "/administracao/cargos",
      ],
    ]) {
      await open(entry);
      const navigation = await activeTab(title, allowed, label);
      assert.equal(await navigation.getByRole("link").count(), 1);
      await page.goto(new URL(denied, base).href);
      await page
        .getByRole("heading", { name: "Acesso negado", level: 1 })
        .waitFor();
    }
    limitedPermissions = [];
    for (const entry of ["/recadastramento", "/administracao"]) {
      await page.goto(new URL(entry, base).href);
      await page
        .getByRole("heading", { name: "Acesso negado", level: 1 })
        .waitFor();
    }

    authenticated = false;
    await page.addInitScript(() => {
      if (location.pathname === "/registro") {
        sessionStorage.setItem(
          "transporte-seduc:student-access",
          JSON.stringify({ fluxo: "inscricao", data: { cpf: "00000000000" } }),
        );
      }
    });
    for (const [path, title] of [
      ["/login", "Acesso administrativo"],
      ["/area-estudante", "Portal do estudante"],
      ["/area-aluno", "Inscrição no transporte universitário"],
      ["/recadastro", "Recadastramento no transporte universitário"],
      ["/recuperar-senha", "Recuperar acesso"],
      ["/redefinir-senha", "Redefinir senha"],
      ["/reset-password", "Redefinir senha"],
      ["/registro", "Identidade Civil"],
    ]) {
      await page.goto(new URL(path, base).href);
      const heading = page.getByRole("heading", {
        name: title,
        level: 1,
        exact: true,
      });
      for (const width of [375, 1366]) {
        await page.setViewportSize({ width, height: 900 });
        await heading.waitFor();
        await assertDescription(heading);
      }
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
