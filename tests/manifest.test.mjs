import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (path) => JSON.parse(readFileSync(join(root, path), "utf8"));

const manifest = readJson("manifest.json");
const locales = readdirSync(join(root, "_locales"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();
const messagesByLocale = Object.fromEntries(
  locales.map((locale) => [locale, readJson(join("_locales", locale, "messages.json"))]),
);

// Limites do Chrome para os campos localizados do manifest: nome até 75
// caracteres e descrição curta até 132. Uma tradução acima do limite pode
// travar a publicação do pacote inteiro na Chrome Web Store.
const MESSAGE_LIMITS = { extName: 75, extDescription: 132 };

test("manifest é MV3 com versão no formato do Chrome", () => {
  assert.equal(manifest.manifest_version, 3);
  assert.match(manifest.version, /^\d+(\.\d+){0,3}$/);
  for (const part of manifest.version.split(".")) {
    assert.ok(Number(part) <= 65535, `parte da versão acima de 65535: ${part}`);
  }
});

test("default_locale existe e todos os locales têm as mesmas chaves", () => {
  assert.ok(locales.includes(manifest.default_locale), "default_locale sem pasta em _locales");
  const reference = Object.keys(messagesByLocale[manifest.default_locale]).sort();
  for (const locale of locales) {
    assert.deepEqual(
      Object.keys(messagesByLocale[locale]).sort(),
      reference,
      `_locales/${locale} diverge das chaves de ${manifest.default_locale}`,
    );
  }
});

test("toda chave __MSG_ do manifest existe em todos os locales, dentro do limite", () => {
  const keys = [...JSON.stringify(manifest).matchAll(/__MSG_([A-Za-z0-9_]+)__/g)].map(
    (match) => match[1],
  );
  assert.ok(keys.length > 0, "manifest sem nenhuma chave __MSG_");
  for (const locale of locales) {
    for (const key of keys) {
      const message = messagesByLocale[locale][key]?.message;
      assert.equal(typeof message, "string", `_locales/${locale} sem a chave ${key}`);
      assert.ok(message.trim().length > 0, `_locales/${locale}/${key} vazia`);
      const limit = MESSAGE_LIMITS[key];
      if (limit) {
        assert.ok(
          message.length <= limit,
          `_locales/${locale}/${key} tem ${message.length} caracteres (limite ${limit})`,
        );
      }
    }
  }
});

test("arquivos referenciados pelo manifest existem no pacote", () => {
  const referenced = [
    manifest.background.service_worker,
    ...Object.values(manifest.icons),
    ...Object.values(manifest.action.default_icon),
  ];
  for (const group of manifest.web_accessible_resources ?? []) {
    for (const resource of group.resources) {
      if (resource.endsWith("/*")) {
        const dir = resource.slice(0, -2);
        assert.ok(existsSync(join(root, dir)), `pasta web acessível ausente: ${dir}`);
        assert.ok(readdirSync(join(root, dir)).length > 0, `pasta web acessível vazia: ${dir}`);
      } else {
        referenced.push(resource);
      }
    }
  }
  for (const file of referenced) {
    assert.ok(existsSync(join(root, file)), `arquivo referenciado ausente: ${file}`);
  }
});

test("ícones são PNG de verdade, não arquivo renomeado", () => {
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const file of Object.values(manifest.icons)) {
    const head = readFileSync(join(root, file)).subarray(0, 8);
    assert.ok(head.equals(pngMagic), `${file} não começa com a assinatura PNG`);
  }
});

test("permissões ficam no mínimo prometido no README, sem host_permissions", () => {
  assert.deepEqual([...manifest.permissions].sort(), ["activeTab", "downloads", "scripting"]);
  assert.equal(manifest.host_permissions, undefined);
  assert.equal(manifest.optional_host_permissions, undefined);
});

test("comando de teclado que o background escuta está declarado", () => {
  const background = readFileSync(join(root, manifest.background.service_worker), "utf8");
  const listened = [...background.matchAll(/command !== "([^"]+)"/g)].map((match) => match[1]);
  assert.ok(listened.length > 0, "background sem listener de comando");
  for (const command of listened) {
    assert.ok(manifest.commands?.[command], `comando ${command} ouvido mas não declarado`);
    assert.ok(
      manifest.commands[command].description,
      `comando ${command} sem descrição localizada`,
    );
  }
});

test("arquivos injetados pelo background existem no pacote", () => {
  const background = readFileSync(join(root, manifest.background.service_worker), "utf8");
  const injected = [...background.matchAll(/files: \[([^\]]+)\]/g)].flatMap((match) =>
    [...match[1].matchAll(/"([^"]+)"/g)].map((file) => file[1]),
  );
  assert.ok(injected.length > 0, "background sem injeção de arquivos");
  for (const file of injected) {
    assert.ok(existsSync(join(root, file)), `arquivo injetado ausente: ${file}`);
  }
});
