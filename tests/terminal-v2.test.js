// Tests for index-v2.html — no dependencies (node:test + node:assert).
// Run: npm test  (or: node --test tests/)
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index-v2.html'), 'utf8');

function extractFn(name) {
  // Extract `function name(...) { ... }` with brace matching.
  const start = html.indexOf(`function ${name}(`);
  assert.ok(start !== -1, `${name} not found in index-v2.html`);
  let i = html.indexOf('{', start);
  let depth = 0;
  for (let j = i; j < html.length; j++) {
    if (html[j] === '{') depth++;
    else if (html[j] === '}') {
      depth--;
      if (depth === 0) return html.slice(start, j + 1);
    }
  }
  throw new Error(`unbalanced braces for ${name}`);
}

const escapeHtml = eval(`(${extractFn('escapeHtml').replace('function escapeHtml', 'function')})`);
const tokenize = eval(`(${extractFn('tokenize').replace('function tokenize', 'function')})`);

// resolvePath depends on `currentPath` — provide a stub value per test.
const resolveSrc = extractFn('resolvePath');
const makeResolve = (getPath) =>
  new Function('currentPath', `${resolveSrc}; return resolvePath;`)(getPath);

test('escapeHtml escapes markup-significant characters', () => {
  assert.equal(escapeHtml('<img src=x onerror=alert(1)>'), '&lt;img src=x onerror=alert(1)&gt;');
  assert.equal(escapeHtml(`a & "b" 'c'`), 'a &amp; &quot;b&quot; &#39;c&#39;');
  assert.equal(escapeHtml('plain text'), 'plain text');
});

test('tokenize respects quotes and escapes', () => {
  assert.deepEqual(tokenize('ls -la'), ['ls', '-la']);
  assert.deepEqual(tokenize('echo "hello world"'), ['echo', 'hello world']);
  assert.deepEqual(tokenize("echo 'hello world'"), ['echo', 'hello world']);
  assert.deepEqual(tokenize('echo hello\\ world'), ['echo', 'hello world']);
  assert.deepEqual(tokenize('  pacman   -S   htop  '), ['pacman', '-S', 'htop']);
  assert.deepEqual(tokenize(''), []);
  assert.deepEqual(tokenize('echo ""'), ['echo', '']);
});

test('resolvePath normalizes ., .., ~ and empty input', () => {
  const resolve = makeResolve('/home/arch');
  assert.equal(resolve(''), '/home/arch');
  assert.equal(resolve('.'), '/home/arch');
  assert.equal(resolve('..'), '/home');
  assert.equal(resolve('~/Documents'), '/home/arch/Documents');
  assert.equal(resolve('/etc/../etc/hosts'), '/etc/hosts');
  assert.equal(resolve('/'), '/');
  const resolveRoot = makeResolve('/');
  assert.equal(resolveRoot('..'), '/');
});

test('v2 removes the unused Tailwind CDN dependency', () => {
  assert.ok(!html.includes('cdn.jsdelivr.net/npm/@tailwindcss/browser'), 'Tailwind CDN must be gone');
  assert.ok(!html.includes('tailwindcss'), 'no tailwind references');
});

test('v2 ships XSS defenses', () => {
  assert.ok(html.includes('function escapeHtml'), 'escapeHtml helper exists');
  assert.ok(html.includes('function sanitizeHtml'), 'sanitizeHtml helper exists');
  assert.ok(html.includes('sanitizeHtml(text)'), 'appendOutput sanitizes');
  assert.ok(html.includes('escapeHtml(input)'), 'command echo is escaped');
  assert.ok(html.includes('escapeHtml(inputEl.value)'), 'Ctrl+C echo is escaped');
  assert.ok(html.includes('bar.textContent'), 'pacman progress uses textContent');
  assert.ok(!html.includes('bar.innerHTML'), 'no raw innerHTML progress bar');
});

test('v2 fixes VFS bookkeeping and adds cp/mv', () => {
  assert.ok(html.includes('function addToParent'), 'addToParent helper');
  assert.ok(html.includes('function removeFromParent'), 'removeFromParent helper');
  assert.ok(html.includes('function deleteRecursive'), 'recursive delete');
  assert.ok(html.includes('cp: (args)'), 'cp handler exists');
  assert.ok(html.includes('mv: (args)'), 'mv handler exists');
  assert.ok(!html.includes('children.push(args[0])'), 'raw args[0] push bug is gone');
});

test('v2 rejects unknown pacman packages and supports cancellation', () => {
  assert.ok(html.includes('target not found'), 'unknown package error');
  assert.ok(html.includes('activeJobId'), 'job cancellation token');
  assert.ok(html.includes('activeJobId++'), 'Ctrl+C cancels jobs');
});

test('v2 caps output and persists state', () => {
  assert.ok(html.includes('MAX_OUTPUT_LINES'), 'output cap');
  assert.ok(html.includes('trimOutput'), 'trimOutput helper');
  assert.ok(html.includes('localStorage'), 'persistence');
  assert.ok(html.includes('function saveState'), 'saveState');
  assert.ok(html.includes('function loadState'), 'loadState');
});

test('v2 improves accessibility', () => {
  assert.ok(html.includes('role="log"'), 'output has role=log');
  assert.ok(html.includes('aria-live="polite"'), 'output is a live region');
  assert.ok(html.includes('aria-label="Close terminal'), 'close button labelled');
  assert.ok(html.includes('for="command-input"'), 'input has a label');
  assert.ok(html.includes('prefers-reduced-motion'), 'reduced-motion support');
});

test('v1 file is untouched by the v2 build', () => {
  const v1 = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.ok(v1.includes('cdn.jsdelivr.net/npm/@tailwindcss/browser'), 'v1 still has Tailwind CDN');
  assert.ok(!v1.includes('function escapeHtml'), 'v1 has no escapeHtml');
});
