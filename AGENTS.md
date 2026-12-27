# AGENTS.md

Shared guide for AI coding agents (**Antigravity**, **OpenCode**, and **Devin**) working in the **Aurexxops** repository.

## Project Overview

Aurexxops is a zero-build, single-page static agency website (`lang="en-IN"`) for Website Development, Digital Marketing, Automation, and Excel Work services, deployed on Vercel.

- **Repository**: `https://github.com/sudhanshusharma90069-gif/Aurexxops.git` (default branch: `main`)
- **Hosting**: Vercel static site + zero-dependency Node.js Serverless Function (`api/contact.js`, linked project: `aurexxops`)
- **Architecture**: Single HTML file with inline Tailwind config, custom CSS, and vanilla JavaScript, backed by a built-in `fetch` Vercel Serverless endpoint — no bundler, package manager, or build step.

## Tech Stack

- **Markup**: HTML5 (`index.html`, ~1,022 lines)
- **Styling**:
  - Tailwind CSS via Play CDN (`https://cdn.tailwindcss.com`) with inline `tailwind.config`
  - Custom CSS in `<style>` (CSS custom properties, glassmorphism, animations, scrollbar, form styles)
- **Fonts & Icons**:
  - Google Fonts: `Inter` (300–800) and `Playfair Display` (700, 900)
  - Font Awesome `6.4.0` (cdnjs)
- **3D / Graphics**:
  - Three.js `0.160.0` (cdnjs) — custom GLSL shader particle field on `#hero-canvas` (desktop only: `>= 768px`)
- **External Media**: Unsplash photography (About & Portfolio sections) and `https://grainy-gradients.vercel.app/noise.svg` subtle noise texture

## Folder Structure

```text
AUREXXOPS/
├── AGENTS.md           # Shared instructions for AI coding agents
├── api/
│   ├── chat.js         # Zero-dependency Vercel Serverless Function (POST sandboxed business chat)
│   └── contact.js      # Zero-dependency Vercel Serverless Function (POST lead alert + inline buttons)
├── index.html          # Entire site (markup, Tailwind config, custom CSS, inline JS, chat widget)
├── logo.png            # Brand logo (512x512 RGBA PNG, ~249 KB)
├── .gitignore          # Excludes .vercel and .env*
├── .env.local          # Local environment variables (gitignored — do not read or commit)
└── .vercel/            # Local Vercel CLI link metadata (gitignored)
    ├── project.json    # Linked Vercel project ID, org ID, and name (aurexxops)
    └── README.txt
```

## Run, Check & Deploy Commands

There is **no `package.json`, build command, linter, or automated test suite** in this repository. Do not assume `npm run dev`, `npm run build`, or `npm test` exist.

### Local Preview
```bash
# Recommended (Python 3 is available)
python3 -m http.server 8000
# Open http://localhost:8000

# Alternatives
npx serve .
vercel dev
```

### Deployment (Only When Explicitly Requested)
```bash
vercel            # Preview deployment
vercel --prod     # Production deployment
```

### Verification Checklist After Edits
Since there are no automated tests yet, verify changes with:
1. Serve locally and check Browser DevTools Console for zero JS/CSS errors.
2. Confirm inline `<script>` syntax is valid (e.g., extract script blocks or inspect in browser).
3. Test anchor navigation (`#home`, `#services`, `#about`, `#portfolio`, `#contact`) and smooth scrolling.
4. Test responsive layouts on mobile (`< 768px`: mobile menu toggle, Three.js skipped) and desktop (`>= 768px`: `#hero-canvas` particles, service card tilt effect).
5. Confirm `logo.png` loads cleanly (and `onerror` fallbacks remain intact).
6. Check `git diff` and `git status` before finishing; ensure `.env.local` and `.vercel/` are untouched and untracked.

## Design System

Maintain the existing luxury **Dark Charcoal + Metallic Gold** theme:

| Token | Value | Usage |
| --- | --- | --- |
| `--charcoal-900` / `charcoal-900` | `#0F1419` | Primary background |
| `--charcoal-800` / `charcoal-800` | `#1A2128` | Secondary background / hover surface |
| `--slate-800` / `slate-800` | `#232B33` | Card surface / dark button surface |
| `--gold-500` / `gold-500` | `#C8A46B` | Primary gold accent |
| `--gold-400` / `gold-400` | `#E2C28B` | Highlight gold accent |
| `--gold-300` / `gold-300` | `#F0E6D2` | Light gold gradient stop |
| `--text-white` / `text-white` | `#F8F9FA` | Primary text |
| `--text-silver` / `text-text-silver` | `#9CA3AF` | Secondary / muted text |
| `--gold-border` | `rgba(200, 164, 107, 0.2)` | Subtle borders |

- **Typography**: `Playfair Display` (`font-serif`) for headings (`h1`, `h2`, `h3`); `Inter` (`font-sans`) for body copy.
- **Reusable CSS classes** in `index.html`: `.glass`, `.glass-hover`, `.nav-glass`, `.logo-img`, `.text-gradient-gold`, `.bg-gradient-luxury`, `.tilt-card`, `.service-card-premium`, `.btn-gold`, `.btn-dark`, `.reveal`, `.input-dark`, `.mobile-menu-link`.

## Coding Rules

1. **Stay zero-build by default**: Do not migrate to React/Next.js/Vite or introduce `package.json`, build tools, or extra dependencies unless the user explicitly requests it.
2. **Preserve structure and formatting**:
   - Use **4-space indentation** to match `index.html`.
   - Keep semantic `<section>` IDs aligned with navbar/footer links (`#home`, `#services`, `#about`, `#portfolio`, `#contact`).
   - Do not rename or remove DOM IDs wired to JavaScript without updating every reference: `loader`, `loaderFallback`, `hero-canvas`, `navbar`, `mobileMenuBtn`, `mobileMenu`, `contactForm`, `contact-gotcha`, `formSuccess`, `formError`, `formErrorText`, `chatToggleBtn`, `chatWidgetPanel`, `chatCloseBtn`, `chatMessages`, `chatForm`, `chatInput`, `chatSendBtn`, `currentYear`, `scrollTop`. (Existing non-JS IDs `loaderLogo` and `servicesGrid` are also safe to preserve.)
3. **Asset & path safety**:
   - Use relative paths for local assets (e.g., `logo.png`) so Vercel static hosting serves them correctly.
   - Keep `onerror` fallback markup for `logo.png`.
   - Avoid adding large uncompressed images (`logo.png` has been optimized to 512x512, ~249 KB); optimize new media before committing.
4. **JavaScript conventions**:
   - Keep Three.js disabled on viewports `< 768px` for mobile performance.
   - Guard DOM element lookups before attaching listeners or mutating classes.
   - Avoid introducing unnecessary global variables.
5. **Security & secrets**:
   - Never read, print, hardcode, or commit secrets from `.env.local` or `.vercel/`.
   - Keep third-party CDN scripts pinned to explicit versions where possible (e.g., Three.js `0.160.0`, Font Awesome `6.4.0`).
6. **Git hygiene**:
   - Follow Conventional Commits matching repo history (`feat:`, `fix:`, `docs:`, `chore:`).
   - Keep changes minimal and scoped to the user's request.
   - Do not run `git push` or `vercel --prod` without explicit user permission.

## Known Limitations & Gotchas

Keep these verified quirks in mind when modifying `index.html`:

- **Contact form backend (`api/contact.js`)**: `#contactForm` submits JSON via `fetch('/api/contact', { method: 'POST' })` with hidden honeypot field `_gotcha` (silent `200` drop if filled). Uses built-in `fetch` only (zero npm dependencies), validates `name`/`email`/`service`/`message`, escapes HTML, and returns `503` if required env vars are missing (never leaks tokens or stack traces).
  - Required Vercel env vars (names only — never commit values): `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`.
  - Optional Vercel env vars for Resend email copy: `RESEND_API_KEY`, `CONTACT_TO_EMAIL` (and optional `CONTACT_FROM_EMAIL`).
  - Optional Vercel env vars for the local Jarvis lead webhook (fire-and-forget, 4s timeout, never blocks the form): `JARVIS_WEBHOOK_URL` (e.g. `http://127.0.0.1:8787` or a tunnel URL) and `JARVIS_WEBHOOK_SECRET` (must match `JARVIS_WEBHOOK_SECRET` in the ai-agent-system `.env`). Both must be set or the webhook is skipped.
  - Note: `python3 -m http.server 8000` serves static assets only; use `vercel dev` to exercise `/api/contact` and `/api/chat` locally.
- **Sandboxed AI chat widget (`api/chat.js`)**: Floating Dark Charcoal + Gold chat widget renders all replies via `textContent` (zero `innerHTML` sinks) and calls `POST /api/chat` with `message` (`<= 500` chars) and up to 6 prior turns. Zero Jarvis/Mac tool access, read-only Aurexxops business prompt, lightweight per-IP rate limit, and `503` fallback to `#contact` if missing config.
  - Vercel env vars (names only — never commit values; at least one API key required): `GEMINI_API_KEY`, `GEMINI_CHAT_MODEL`, `GEMINI_CHAT_MODELS`, `DEEPSEEK_API_KEY`, `DEEPSEEK_CHAT_MODEL`, `NVIDIA_API_KEY`, `NVIDIA_CHAT_MODEL`, `NVIDIA_API_URL`, `OPENROUTER_API_KEY`, `OPENROUTER_CHAT_MODEL`, `OPENROUTER_CHAT_MODELS`, `OPENROUTER_API_URL`, `GROQ_API_KEY`, `GROQ_CHAT_MODEL`, `GROQ_API_URL`. Optional ordering: `CHAT_PROVIDER_ORDER` (comma list) or `CHAT_PRIMARY_PROVIDER`. Default provider order is Gemini → DeepSeek → NVIDIA NIM → OpenRouter → Groq.
- **Placeholder content**: Email (`hello@aurexxops.com`), phone (`+91 98765 43210`), and social links (`href="#"`) are placeholders. (Footer copyright year uses `#currentYear` with a dynamic JS fallback to `2026`.)
- **Navbar height toggle**: The scroll handler swaps `.h-20` ↔ `.h-16` inside `#navbar`; preserve those classes if editing the navbar.
- **Tailwind token convention**: Top-level `silver` (`#9CA3AF`) and nested `text.silver` both exist in `tailwind.config`. Use `border-gold-500/20` (or `/15`, `/10`) for Tailwind border utilities rather than the CSS variable name `border-gold-border` (which only exists in `:root` as `--gold-border`).
- **Three.js viewport lifecycle**: `#hero-canvas` particles are managed by `threeInstance` / `handleThreeViewport()` (`>= 768px` initializes/resizes, `< 768px` cancels `requestAnimationFrame`, removes `mousemove`, and disposes resources). Always keep cleanup balanced when modifying the shader or listeners.
