const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");
const ts = require("typescript");

function navigation() {
  const file = path.resolve(
    __dirname,
    "../src/services/navigation/account-navigation.ts",
  );
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS },
    }).outputText,
    { exports },
  );
  return exports;
}

test("conta estudante segue portal e administrador com todas permissoes segue painel", () => {
  const { accountHome, isStudentAccount } = navigation();
  const student = {
    roles: ["estudante"],
    permissions: ["presencas.registrar"],
  };
  const admin = {
    roles: ["admin"],
    permissions: ["presencas.registrar", "users.view"],
  };
  assert.equal(accountHome(student), "/portal-estudante");
  assert.equal(accountHome(admin), "/");
  assert.equal(isStudentAccount(admin), false);
});

test("retorno do QR e restrito ao fluxo interno de presenca", () => {
  const { accountHome, isPortalPath } = navigation();
  assert.equal(
    accountHome({ roles: ["estudante"] }, true),
    "/portal-estudante/presenca",
  );
  assert.equal(isPortalPath("/presenca/scan"), true);
  assert.equal(isPortalPath("/portal-estudante/frequencia"), true);
  assert.equal(isPortalPath("/portal-estudante-falso"), false);
  assert.equal(isPortalPath("https://evil.test/portal-estudante"), false);
});

test("sessão restaurada usa autorização do servidor e só retorna a destinos conhecidos", () => {
  const { accountHome, studentLoginPath, isStudentAccount } = navigation();
  const student = { roles: ["estudante"], portal: "estudante" };
  const mixed = { roles: ["estudante", "gestor"], portal: "administrativo" };
  const destination = "/portal-estudante/frequencia";

  assert.equal(
    studentLoginPath(destination),
    "/area-estudante?destino=%2Fportal-estudante%2Ffrequencia",
  );
  assert.equal(studentLoginPath("/presenca/scan"), "/area-estudante");
  assert.equal(accountHome(student, false, destination), destination);
  assert.equal(
    accountHome(student, true, destination),
    "/portal-estudante/presenca",
  );
  assert.equal(accountHome(mixed, true, destination), "/");
  assert.equal(isStudentAccount({ ...student, portal: null }), false);
  for (const unsafe of [
    "//example.test",
    "https://example.test/portal-estudante",
    "/portal-estudante/../login",
    "/portal-estudante/presenca?next=/login",
  ]) {
    assert.equal(accountHome(student, false, unsafe), "/portal-estudante");
    assert.equal(studentLoginPath(unsafe), "/area-estudante");
  }
});

test("recuperação aceita somente os dois contextos de login", () => {
  const { loginPath, readAuthPortal, recoveryPath } = navigation();

  assert.equal(
    recoveryPath(readAuthPortal("estudante")),
    "/recuperar-senha?portal=estudante",
  );
  assert.equal(
    recoveryPath(readAuthPortal("administrativo")),
    "/recuperar-senha?portal=administrativo",
  );
  assert.equal(loginPath(readAuthPortal("estudante")), "/area-estudante");
  assert.equal(loginPath(readAuthPortal("https://example.test")), "/login");
  assert.equal(readAuthPortal(["estudante", "administrativo"]), null);
});
