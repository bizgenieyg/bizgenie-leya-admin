const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const { createHash } = require('node:crypto');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

function load(file, dependencies = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2020 },
  }).outputText, { exports, require: name => dependencies[name] ?? require(name) });
  return exports;
}
const content = load('lib/privacy-policy.ts');
const page = load('app/privacy/page.tsx', { '@/lib/privacy-policy': content }).default;
const approvedHashes = {
  "en": "b4c831761ec9e529547244fb62a14b00dfb8c90580d0022f0aa5ff1ca0f2204c",
  "he": "f52b4423b58030917a8202a4e9f41d1958aaa215740926962c3fe711beeeb33c",
  "ru": "d32fc917674bb7bc6e6a40a76fba8605cec3a71d4d894c5ed58fb7c64e9495e2"
};

for (const language of ['en', 'he', 'ru']) {
  test(`privacy copy in ${language} matches the approved task verbatim`, () => {
    assert.equal(createHash('sha256').update(JSON.stringify(content.privacyPolicy[language])).digest('hex'), approvedHashes[language]);
    const html = renderToStaticMarkup(React.createElement(page, { searchParams: { lang: language } }));
    assert.match(html, new RegExp(`lang="${language}" dir="${language === 'he' ? 'rtl' : 'ltr'}"`));
    assert.equal((html.match(/<h2>/g) ?? []).length, 9);
    assert.match(html, /href="\/privacy\?lang=en"/);
    assert.match(html, /href="\/privacy\?lang=he"/);
    assert.match(html, /href="\/privacy\?lang=ru"/);
  });
}

test('privacy defaults to English for missing, invalid or repeated query language', () => {
  for (const lang of [undefined, 'fr', ['he', 'ru']]) {
    const html = renderToStaticMarkup(React.createElement(page, { searchParams: { lang } }));
    assert.match(html, /lang="en" dir="ltr"/);
    assert.match(html, /Last updated: 17 December 2026/);
  }
});

test('privacy is excluded from protected middleware routes', () => {
  const { config } = load('middleware.ts');
  assert.equal(config.matcher.some(pattern => '/privacy'.startsWith(pattern.split('/:')[0])), false);
  assert.match(readFileSync('components/ui/public-shell.tsx', 'utf8'), /<footer[^>]*>.*href="\/privacy".*Privacy/);
});

test('privacy HTTP is public and Hebrew has RTL without a session', { skip: !process.env.PRIVACY_TEST_URL }, async () => {
  for (const [path, language, direction] of [['/privacy', 'en', 'ltr'], ['/privacy?lang=he', 'he', 'rtl'], ['/privacy?lang=ru', 'ru', 'ltr']]) {
    const response = await fetch(new URL(path, process.env.PRIVACY_TEST_URL), { redirect: 'manual' });
    assert.equal(response.status, 200);
    assert.match(await response.text(), new RegExp(`lang="${language}" dir="${direction}"`));
  }
});
