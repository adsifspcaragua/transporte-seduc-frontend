import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PROFILE_PLAYWRIGHT ?? "playwright");
const frontend = process.env.PROFILE_FRONTEND ?? "http://127.0.0.1:3106";
const api = process.env.PROFILE_API ?? "http://127.0.0.1:8106/api";
const log = process.env.PROFILE_DELIVERY_LOG;
assert.ok(log, "Aponte PROFILE_DELIVERY_LOG para a captura da API de teste.");

const browser = await chromium.launch({
  channel: "chrome",
  executablePath: process.env.PROFILE_CHROME,
});
const initialPassword = "password";
const newPassword = "Uma senha nova 2026!";
const first = await browser.newContext({
  viewport: { width: 1280, height: 800 },
});
const second = await browser.newContext();
const studentContext = await browser.newContext({
  viewport: { width: 375, height: 610 },
});
const page = await first.newPage();
const peer = await second.newPage();
const student = await studentContext.newPage();
const adminCpf = "52998224725";
const studentCpf = "11144477735";

async function login(
  tab,
  cpf,
  password = initialPassword,
  studentPortal = false,
) {
  const loginPath = studentPortal ? "/area-estudante" : "/login";
  const area = studentPortal ? "/portal-estudante/conta" : "/perfil";
  await tab.goto(frontend + loginPath);
  await tab.locator('input[name="cpf"]').fill(cpf);
  await tab.locator('input[name="password"]').fill(password);
  const response = tab.waitForResponse(
    (response) =>
      response.url() === `${api}/login` &&
      response.request().method() === "POST",
  );
  await tab
    .getByRole("button", {
      name: studentPortal ? "Entrar no portal" : "Entrar",
      exact: true,
    })
    .click();
  assert.equal((await response).status(), 200);
  await tab.waitForURL((url) => url.pathname !== loginPath);
  await tab.goto(frontend + area);
  await tab.getByRole("button", { name: "Editar perfil" }).waitFor();
}

async function account(tab) {
  const response = await tab.request.get(`${api}/me`, {
    headers: { Origin: frontend },
  });
  assert.equal(response.status(), 200);
  return response.json();
}

async function deliveryLogLength() {
  return (await readFile(log, "utf8").catch(() => "")).length;
}

async function deliveredCode(kind, offset) {
  for (let i = 0; i < 40; i++) {
    const contents = (await readFile(log, "utf8").catch(() => "")).slice(
      offset,
    );
    const matches =
      kind === "email"
        ? [...contents.matchAll(/<strong\b[^>]*>(\d{6})<\/strong>/g)]
        : [...contents.matchAll(/SMS para 12991113333: (\d{6})/g)];
    if (matches.length) return matches.at(-1)[1];
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`O transporte de teste não capturou o código de ${kind}`);
}

async function fill(dialog, field, value) {
  await dialog.locator(`[name="${field}"]`).fill(value);
}

const edit = (tab) => tab.getByRole("button", { name: "Editar perfil" });
const save = (dialog) =>
  dialog.getByRole("button", { name: "Salvar", exact: true });

try {
  await login(page, adminCpf);
  await login(peer, adminCpf);
  const original = await account(page);

  await edit(page).click();
  const dialog = page.getByRole("dialog");
  assert.equal(
    await dialog.locator('[name="name"]').inputValue(),
    original.name,
  );
  assert.equal(
    await dialog.locator('[name="email"]').inputValue(),
    original.email,
  );
  assert.equal(await dialog.locator('[name="matricula"]').count(), 0);
  assert.equal(
    await page.evaluate(() => document.activeElement?.getAttribute("name")),
    "name",
  );
  await fill(dialog, "name", "Rascunho descartado");
  await page.keyboard.press("Escape");
  await dialog
    .getByRole("heading", { name: "Descartar alterações?" })
    .waitFor();
  await dialog.getByRole("button", { name: "Continuar editando" }).click();
  assert.equal(
    await dialog.locator('[name="name"]').inputValue(),
    "Rascunho descartado",
  );
  await dialog.getByRole("button", { name: "Cancelar" }).click();
  await dialog.waitFor({ state: "hidden" });
  assert.equal((await account(page)).name, original.name);
  assert.equal(
    await edit(page).evaluate((button) => button === document.activeElement),
    true,
  );

  await edit(page).click();
  await fill(dialog, "name", " ");
  await save(dialog).click();
  await dialog.getByText("Preencha este campo.").waitFor();
  await fill(dialog, "name", "Pessoa com Perfil Atualizado");
  await fill(dialog, "cpf", "11111111111");
  await save(dialog).click();
  await dialog.getByText("Informe um CPF válido.").first().waitFor();
  await fill(dialog, "cpf", "12345678909");
  await dialog.getByLabel("Data de nascimento").fill("31132001");
  await page.keyboard.press("Tab");
  await dialog.getByText("Informe uma data de nascimento válida.").waitFor();
  await dialog.getByLabel("Data de nascimento").fill("17062001");
  await fill(dialog, "telefone", "12999990000");
  await fill(dialog, "email", "perfil-novo@example.test");
  await fill(dialog, "current_password", initialPassword);
  const emailOffset = await deliveryLogLength();
  await dialog
    .getByRole("button", { name: "Enviar código para o e-mail" })
    .click();
  await dialog.getByText(/Código enviado para/).waitFor();
  assert.equal((await account(page)).email, original.email);
  await fill(dialog, "email_code", await deliveredCode("email", emailOffset));
  await save(dialog).click();
  await page.getByText("Perfil atualizado com sucesso.").waitFor();
  const updated = await account(page);
  assert.equal(updated.cpf, "12345678909");
  assert.equal(updated.data_nascimento, "2001-06-17");
  assert.equal(updated.telefone, "12999990000");
  assert.equal(updated.email, "perfil-novo@example.test");
  await page
    .getByText("Pessoa com Perfil Atualizado", { exact: true })
    .first()
    .waitFor();

  await page.getByRole("button", { name: "Alterar foto" }).click();
  const file = dialog.locator('input[type="file"]');
  await file.setInputFiles({
    name: "invalid.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from("<svg/>"),
  });
  await dialog
    .getByText("Selecione uma imagem JPG ou PNG de até 1 MB.")
    .waitFor();
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+Xv2kAAAAASUVORK5CYII=",
    "base64",
  );
  await file.setInputFiles({
    name: "photo.png",
    mimeType: "image/png",
    buffer: png,
  });
  await dialog
    .getByRole("img", { name: "Pré-visualização da nova foto" })
    .waitFor();
  await save(dialog).click();
  await page.getByText("Foto atualizada com sucesso.").waitFor();
  assert.ok((await account(page)).avatar_version);
  await page.waitForFunction(
    () =>
      [...document.querySelectorAll('img[src^="blob:"]')].filter(
        (image) => image.complete && image.naturalWidth > 0,
      ).length === 2,
  );
  await page.reload();
  await page.waitForFunction(() =>
    [...document.querySelectorAll('img[src^="blob:"]')].some(
      (image) => image.complete && image.naturalWidth > 0,
    ),
  );
  await page.getByRole("button", { name: "Alterar foto" }).click();
  await dialog.getByRole("button", { name: "Restaurar avatar padrão" }).click();
  await save(dialog).click();
  await page.getByText("Foto removida.").waitFor();
  assert.equal((await account(page)).avatar_version, null);

  await page.getByRole("button", { name: "Segurança", exact: true }).click();
  await page.getByText("Sessão atual", { exact: true }).waitFor();
  await page.getByRole("button", { name: /^Revogar sessão de/ }).click();
  await dialog.getByRole("button", { name: "Cancelar" }).click();
  assert.equal((await account(peer)).id, original.id);
  await page.getByRole("button", { name: /^Revogar sessão de/ }).click();
  await dialog
    .getByRole("button", { name: "Revogar sessão", exact: true })
    .click();
  await page.getByText("Sessão encerrada.").waitFor();
  assert.equal(
    (
      await peer.request.get(`${api}/me`, { headers: { Origin: frontend } })
    ).status(),
    401,
  );
  assert.equal((await account(page)).id, original.id);
  await login(peer, updated.cpf);

  await page
    .getByRole("button", { name: "Alterar senha", exact: true })
    .click();
  const savePassword = dialog.getByRole("button", { name: "Salvar senha" });
  await fill(dialog, "current_password", "incorreta");
  await fill(dialog, "password", newPassword);
  await fill(dialog, "password_confirmation", "diferente");
  await savePassword.click();
  await dialog
    .getByText("A confirmação deve ser igual à nova senha.")
    .first()
    .waitFor();
  await fill(dialog, "password_confirmation", newPassword);
  await dialog.getByText(/Força estimada da senha: Muito forte/).waitFor();
  await dialog
    .getByRole("button", { name: /mostrar/i })
    .first()
    .click();
  assert.equal(
    await dialog.locator('[name="current_password"]').getAttribute("type"),
    "text",
  );
  await savePassword.click();
  await dialog.getByText("A senha atual está incorreta.").first().waitFor();
  await fill(dialog, "current_password", initialPassword);
  await savePassword.click();
  await page.getByText("Senha alterada com sucesso.").waitFor();
  assert.equal((await account(page)).id, original.id);
  assert.equal(
    (
      await peer.request.get(`${api}/me`, { headers: { Origin: frontend } })
    ).status(),
    401,
  );
  await login(peer, updated.cpf, newPassword);

  await login(student, studentCpf, initialPassword, true);
  await edit(student).click();
  const studentDialog = student.getByRole("dialog");
  assert.equal(
    await studentDialog.locator('[name="course"]').inputValue(),
    "Pedagogia",
  );
  const mobile = await studentDialog.evaluate((element) => {
    const body = element.querySelector("header").nextElementSibling;
    const footer = element.querySelector("footer");
    const initial = footer.getBoundingClientRect().top;
    body.scrollTop = 100;
    return {
      scroll:
        body.scrollTop > 0 && footer.getBoundingClientRect().top === initial,
      fits:
        element.getBoundingClientRect().width <= innerWidth &&
        element.getBoundingClientRect().bottom <= innerHeight,
    };
  });
  assert.deepEqual(mobile, { scroll: true, fits: true });
  await studentDialog.getByRole("button", { name: "Fechar modal" }).focus();
  await student.keyboard.press("Shift+Tab");
  assert.equal(
    await studentDialog.evaluate((element) =>
      element.contains(document.activeElement),
    ),
    true,
  );
  await fill(studentDialog, "matricula", "12345");
  await fill(studentDialog, "course", "Matemática");
  await studentDialog.getByLabel("Instituição de ensino").click();
  await student.getByRole("option", { name: "Instituição Compatível" }).click();
  await fill(studentDialog, "telefone", "12991113333");
  await fill(studentDialog, "current_password", initialPassword);
  const smsOffset = await deliveryLogLength();
  await studentDialog
    .getByRole("button", { name: "Enviar código para o telefone" })
    .click();
  await studentDialog.getByText(/Código enviado para/).waitFor();
  assert.equal((await account(student)).telefone, "12991112222");
  await fill(
    studentDialog,
    "telefone_code",
    await deliveredCode("sms", smsOffset),
  );
  await save(studentDialog).click();
  await student.getByText("Perfil atualizado com sucesso.").waitFor();
  const academic = await account(student);
  assert.equal(academic.matricula, 12345);
  assert.equal(academic.student_profile.course, "Matemática");
  assert.equal(academic.student_profile.instituicao, "Instituição Compatível");
  assert.equal(academic.telefone, "12991113333");

  process.stdout.write(
    "Chrome: edição, contato, avatar, senha, sessões e perfil estudantil aprovados.\n",
  );
} finally {
  await browser.close();
}
