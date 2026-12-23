# v2 — separate improved version

`index.html` (v1) is **untouched**. All improvements live in **`index-v2.html`**,
plus supporting files (`LICENSE`, `package.json`, `tests/`, `.github/workflows/ci.yml`).

Open `index-v2.html` in a browser (or serve the repo root, e.g. `python3 -m http.server`)
to try it. Run tests with `npm test`.

## What changed (mapped to the review)

| # | Review item | v2 fix (`index-v2.html`) |
|---|---|---|
| 1 | XSS via `innerHTML` | `escapeHtml()` for user data (`echo`, `ls`, `cd`, `cat`, `history`, `env`, `man`, command echo, Ctrl+C); `sanitizeHtml()` allowlist sanitizer inside `appendOutput()` (only styled `span`/`div`/`br`/`b`/`i`/`u`, strips scripts/handlers/URLs) protecting all package handlers; pacman progress bar uses `textContent` |
| 2 | VFS ghost files | `touch`/`mkdir` use basename + parent-exists check + dedupe (`addToParent`); `rm` removes from parent, refuses `/`, requires `-r` for dirs, recursive delete (`deleteRecursive`/`removeFromParent`); `resolvePath` handles empty input and fixes `||` precedence |
| 3 | Missing `cp`/`mv`; fake packages | Implemented `cp`/`mv` (incl. subtree move); `pacman -S <unknown>` now errors `target not found` instead of inventing a package |
| 4 | Naive parser | `tokenize()` respects `'…'`/`"…"`/`\` escapes; `dispatch()` split from `executeCommand()` so `sudo` preserves tokens |
| 5 | Async pacman races | `activeJobId` cancellation token guards every timer/interval; Ctrl+C cancels jobs and re-enables input |
| 6 | No tests/CI | `tests/terminal-v2.test.js` (10 tests, `node:test`, zero deps) + `.github/workflows/ci.yml` (syntax check + tests). Pure helpers (`escapeHtml`, `tokenize`, `resolvePath`) are extracted and unit-tested |
| 7 | Unused Tailwind CDN | Removed `@tailwindcss/browser@4` (zero utility classes were used); fonts kept with `preconnect` |
| 8 | Unbounded DOM / no persistence | `MAX_OUTPUT_LINES = 1000` + `trimOutput()`; scroll batched via `requestAnimationFrame`; `localStorage` persistence (`saveState`/`loadState`) for FS, packages, history, env, cwd; new `reset` command clears it |
| 9 | Accessibility / dead buttons | `role="log"` + `aria-live="polite"`, labelled input/buttons, `prefers-reduced-motion`, focus-visible outlines; window buttons wired (close→`exit`, minimize→`clear`, maximize→fullscreen) |
| 10 | Docs drift / no license | `LICENSE` (MIT, matching README claim); this changelog; `help` now lists `reset` |
| 11 | DX tooling | `package.json` (`npm test`), `.editorconfig`, `.gitignore`, in-terminal `window.onerror` handler instead of a blank page |

## Known limitations (still true in v2)

- Many package handlers remain one-line simulations (by design — this is a demo terminal).
- No pipes/redirection/`&&` — the tokenizer handles quoting only.
- State is per-browser (`localStorage`); no cross-device sync.

## Files

- `index-v2.html` — improved terminal (self-contained, no build step)
- `tests/terminal-v2.test.js` — regression tests
- `LICENSE`, `.gitignore`, `.editorconfig`, `package.json`, `.github/workflows/ci.yml`
