// Checagens automáticas do site (rodar com: npm test)
// Usa só o que já vem no Node, sem instalar nada.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import vm from "node:vm";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(root, f), "utf8");
const html = read("index.html");
const css = read("style.css");
const js = read("script.js");

const tags = (name) => html.match(new RegExp(`<${name}\\b[^>]*>`, "gis")) || [];
const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`, "i"));
  return m ? m[1] : null;
};
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
const isLocal = (u) => u && !/^(https?:|mailto:|tel:|#|data:)/.test(u);

test("nenhuma imagem embutida em base64 no HTML ou CSS", () => {
  assert.ok(!/data:image\/(png|jpe?g|webp);base64/.test(html), "HTML tem base64");
  assert.ok(!/data:image\/(png|jpe?g|webp);base64/.test(css), "CSS tem base64");
  assert.ok(Buffer.byteLength(html) < 60_000, "index.html deveria ter menos de 60 KB");
});

test("todas as imagens têm alt, largura e altura", () => {
  for (const img of tags("img")) {
    assert.notEqual(attr(img, "alt"), null, `sem alt: ${img}`);
    assert.ok(attr(img, "width") && attr(img, "height"), `sem width/height: ${img}`);
  }
});

test("todos os arquivos referenciados existem", () => {
  const refs = new Set();
  for (const t of [...tags("img"), ...tags("link"), ...tags("script"), ...tags("source")]) {
    for (const a of ["src", "href"]) if (isLocal(attr(t, a))) refs.add(attr(t, a));
    const srcset = attr(t, "srcset");
    if (srcset) srcset.split(",").forEach((p) => refs.add(p.trim().split(/\s+/)[0]));
  }
  for (const m of css.matchAll(/url\("?([^")]+)"?\)/g)) if (isLocal(m[1])) refs.add(m[1]);
  for (const m of js.matchAll(/"(assets\/[^"]+)"/g)) refs.add(m[1]);
  for (const m of read("site.webmanifest").matchAll(/"src": "\/([^"]+)"/g)) refs.add(m[1]);
  assert.ok(refs.size > 5);
  for (const r of refs) assert.ok(existsSync(join(root, r)), `arquivo não encontrado: ${r}`);
});

test("links internos (#) apontam para ids que existem", () => {
  for (const m of html.matchAll(/href="#([^"]*)"/g)) {
    if (m[1] === "") continue;
    assert.ok(ids.includes(m[1]), `âncora sem destino: #${m[1]}`);
  }
});

test("ids são únicos", () => {
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert.deepEqual(dup, []);
});

test("referências ARIA apontam para ids que existem", () => {
  for (const m of html.matchAll(/aria-(?:describedby|labelledby|controls)="([^"]+)"/g)) {
    for (const id of m[1].split(/\s+/)) assert.ok(ids.includes(id), `aria aponta para id inexistente: ${id}`);
  }
});

test("estrutura básica de acessibilidade", () => {
  assert.match(html, /<html lang="pt-BR">/);
  assert.equal(tags("h1").length, 1, "deve haver exatamente um h1");
  assert.match(html, /class="skip-link" href="#conteudo"/);
  assert.match(html, /<main id="conteudo"/);
  for (const b of tags("button")) assert.ok(attr(b, "type"), `botão sem type: ${b}`);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /:focus-visible/);
});

test("SEO e compartilhamento", () => {
  const meta = (k) => new RegExp(`<meta\\s+(?:name|property)="${k}"`).test(html);
  for (const k of ["description", "og:title", "og:description", "og:image", "og:url", "twitter:card", "theme-color"])
    assert.ok(meta(k), `falta meta ${k}`);
  assert.match(html, /<link rel="canonical" href="https:\/\/sensation-one\.vercel\.app\/"/);
  const og = html.match(/og:image" content="https:\/\/sensation-one\.vercel\.app\/([^"]+)"/)[1];
  assert.ok(existsSync(join(root, og)), "imagem do Open Graph não existe");
  const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
  assert.doesNotThrow(() => JSON.parse(ld), "JSON-LD inválido");
  for (const f of ["robots.txt", "sitemap.xml", "site.webmanifest"]) assert.ok(existsSync(join(root, f)), `falta ${f}`);
  assert.doesNotThrow(() => JSON.parse(read("site.webmanifest")));
  assert.doesNotThrow(() => JSON.parse(read("vercel.json")));
});

test("cores do fundo ambiente estão no formato certo", () => {
  const list = [...html.matchAll(/data-ambient="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(list.length >= 8);
  for (const v of list) assert.match(v, /^#[0-9a-f]{6},#[0-9a-f]{6},#[0-9a-f]{6}$/i, v);
});

test("o quiz conhece todos os sabores dos botões", () => {
  const picks = [...html.matchAll(/data-pick="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(picks.length, 4);
  for (const p of picks) {
    assert.match(js, new RegExp(`\\b${p}: \\{`), `quiz sem dados para ${p}`);
    assert.ok(ids.includes(`sabor-${p}`), `quiz aponta para #sabor-${p}, que não existe`);
  }
});

test("script.js não tem erro de sintaxe", () => {
  assert.doesNotThrow(() => new vm.Script(js, { filename: "script.js" }));
});
